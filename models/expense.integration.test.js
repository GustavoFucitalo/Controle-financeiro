import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import database from "@/infra/database.js";
import expense, { assertUuid } from "./expense.js";

const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

let userId;
let userCount = 0;

/** Cada teste usa um usuário novo, então um não enxerga os gastos do outro. */
async function createUser() {
  userCount += 1;
  const result = await database.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ('Teste', $1, 'hash') RETURNING id`,
    [`teste${userCount}@example.com`],
  );
  return result.rows[0].id;
}

const fixed = (overrides = {}) => ({
  description: "Aluguel",
  amount: "1.500,00",
  category: "moradia",
  recurrence: "mensal",
  spent_on: "2026-01-10",
  ...overrides,
});

const oneOff = (overrides = {}) => ({
  description: "Cinema",
  amount: "80,00",
  category: "lazer",
  recurrence: "avulso",
  spent_on: "2026-12-05",
  ...overrides,
});

const installment = (overrides = {}) => ({
  description: "Perfume",
  amount: "100,00",
  category: "compras",
  recurrence: "parcelado",
  installments: "5",
  spent_on: "2026-11-30",
  ...overrides,
});

const descriptions = (expenses) => expenses.map((e) => e.description);

/** Muda o "hoje" do app (o relógio do banco continua o real). */
const setNow = (instant) => vi.setSystemTime(new Date(instant));

beforeEach(async () => {
  // Só o Date: os timers do pg precisam continuar funcionando.
  vi.useFakeTimers({ toFake: ["Date"] });
  setNow("2026-12-14T15:00:00Z");
  userId = await createUser();
  return () => vi.useRealTimers();
});

afterAll(() => database.getPool().end());

describe("create", () => {
  it("salva o gasto com o valor em centavos e o tipo da categoria", async () => {
    const created = await expense.create(
      userId,
      oneOff({ description: "  Cinema  " }),
    );
    expect(created).toMatchObject({
      description: "Cinema",
      amount_cents: 80_00,
      category: "lazer",
      kind: "desejo",
      recurrence: "avulso",
      spent_on: "2026-12-05",
    });
  });

  it("é fixo e de hoje (em Brasília) quando não informado", async () => {
    // 01h UTC do dia 15 ainda é 22h do dia 14 em Brasília.
    setNow("2026-12-15T01:00:00Z");
    const created = await expense.create(
      userId,
      fixed({ recurrence: undefined, spent_on: undefined }),
    );
    expect(created).toMatchObject({
      recurrence: "mensal",
      spent_on: "2026-12-14",
    });
  });

  it("salva o número de parcelas só no parcelado", async () => {
    expect(await expense.create(userId, installment())).toMatchObject({
      amount_cents: 100_00,
      recurrence: "parcelado",
      installments: 5,
    });
    expect(
      await expense.create(userId, oneOff({ installments: "" })),
    ).toMatchObject({ installments: null });
  });

  it.each([
    ["descrição vazia", { description: "  " }, "entre 1 e 120 caracteres"],
    [
      "descrição longa",
      { description: "a".repeat(121) },
      "entre 1 e 120 caracteres",
    ],
    ["valor zero", { amount: "0" }, "valor do gasto precisa ser maior"],
    ["categoria", { category: "viagem" }, "Categoria inválida"],
    ["tipo", { kind: "luxo" }, "Tipo de gasto inválido"],
    ["recorrência", { recurrence: "anual" }, "Recorrência inválida"],
    [
      "parcelado sem parcelas",
      { recurrence: "parcelado" },
      "número de parcelas não é válido",
    ],
    ["data que não existe", { spent_on: "2026-02-30" }, "data válida"],
    ["data futura", { spent_on: "2026-12-15" }, "não pode estar no futuro"],
    [
      "avulso com data futura",
      { recurrence: "avulso", spent_on: "2026-12-15" },
      "não pode estar no futuro",
    ],
    [
      "1ª parcela longe demais",
      { recurrence: "parcelado", installments: 5, spent_on: "2028-01-01" },
      "no máximo daqui a 12 meses",
    ],
    ["data antiga demais", { spent_on: "1899-12-31" }, "antiga demais"],
  ])("recusa %s", async (_, overrides, message) => {
    await expect(
      expense.create(userId, fixed(overrides)),
    ).rejects.toMatchObject({
      name: "ValidationError",
      message: expect.stringContaining(message),
    });
    expect(await expense.listHistoryByUser(userId)).toEqual([]);
  });
});

describe("listByUser", () => {
  it("traz os fixos e só os avulsos do mês pedido", async () => {
    await expense.create(userId, fixed());
    for (const spent_on of [
      "2026-10-31",
      "2026-11-01",
      "2026-11-30",
      "2026-12-01",
    ]) {
      await expense.create(userId, oneOff({ description: spent_on, spent_on }));
    }

    const november = await expense.listByUser(userId, { month: "2026-11" });
    expect(descriptions(november)).toEqual([
      "Aluguel",
      "2026-11-30",
      "2026-11-01",
    ]);
  });

  it("traz o parcelado do mês da primeira até o da última parcela", async () => {
    await expense.create(userId, installment());
    const months = [];
    for (const month of ["2026-10", "2026-11", "2027-03", "2027-04"]) {
      const expenses = await expense.listByUser(userId, { month });
      months.push([month, expenses.length]);
    }
    expect(months).toEqual([
      ["2026-10", 0],
      ["2026-11", 1],
      ["2027-03", 1],
      ["2027-04", 0],
    ]);
  });

  it("traz no próximo mês os fixos e as parcelas que vão cair nele", async () => {
    await expense.create(userId, fixed());
    await expense.create(userId, oneOff());
    await expense.create(
      userId,
      installment({ description: "Começa", spent_on: "2027-01-11" }),
    );
    await expense.create(
      userId,
      installment({ description: "Termina em dezembro", installments: 2 }),
    );
    const january = await expense.listByUser(userId, { month: "2027-01" });
    expect(descriptions(january)).toEqual(["Aluguel", "Começa"]);
  });

  it("usa o mês atual quando nenhum é informado", async () => {
    await expense.create(userId, oneOff({ spent_on: "2026-11-30" }));
    await expense.create(userId, oneOff({ description: "Presente" }));
    expect(descriptions(await expense.listByUser(userId))).toEqual([
      "Presente",
    ]);
  });

  it("ordena os fixos do maior para o menor, antes dos avulsos", async () => {
    await expense.create(userId, oneOff({ amount: "9.000,00" }));
    await expense.create(userId, fixed({ description: "Luz", amount: "200" }));
    await expense.create(userId, fixed());
    expect(descriptions(await expense.listByUser(userId))).toEqual([
      "Aluguel",
      "Luz",
      "Cinema",
    ]);
  });

  it("não mostra gastos de outro usuário", async () => {
    await expense.create(await createUser(), fixed());
    expect(await expense.listByUser(userId)).toEqual([]);
  });

  it("recusa mês inválido", async () => {
    await expect(
      expense.listByUser(userId, { month: "2026-13" }),
    ).rejects.toThrow("Mês inválido");
  });
});

describe("listUpcomingByUser", () => {
  it("traz só os parcelados que começam depois do mês atual", async () => {
    const upcoming = (description, spent_on) =>
      expense.create(userId, installment({ description, spent_on }));
    await upcoming("Março", "2027-03-05");
    await upcoming("Janeiro", "2027-01-01");
    await upcoming("Dezembro", "2026-12-31");
    await expense.create(await createUser(), installment());
    await expense.create(userId, fixed());

    expect(descriptions(await expense.listUpcomingByUser(userId))).toEqual([
      "Janeiro",
      "Março",
    ]);
    // O que começa ainda neste mês já faz parte do mês atual.
    expect(descriptions(await expense.listByUser(userId))).toEqual([
      "Aluguel",
      "Dezembro",
    ]);
  });

  it("não mostra os de outro usuário nem os excluídos", async () => {
    const future = installment({ spent_on: "2027-01-10" });
    await expense.create(await createUser(), future);
    const { id } = await expense.create(userId, future);
    await expense.remove(userId, id);
    expect(await expense.listUpcomingByUser(userId)).toEqual([]);
  });
});

describe("update", () => {
  it("recomeça o histórico se a 1ª parcela ainda não chegou", async () => {
    const { id } = await expense.create(
      userId,
      installment({ spent_on: "2027-01-10" }),
    );
    const amounts = async () =>
      (await expense.listHistoryByUser(userId))[0].amounts;

    await expense.update(userId, id, { amount: "120" });
    expect(await amounts()).toEqual([
      { amount_cents: 120_00, effective_on: "2027-01-10" },
    ]);

    // Antecipar a data junto com o valor não deixa o valor antigo para depois.
    await expense.update(userId, id, { amount: "90", spent_on: "2026-12-01" });
    expect(await amounts()).toEqual([
      { amount_cents: 90_00, effective_on: "2026-12-01" },
    ]);
  });

  it("só deixa a data no futuro enquanto o gasto é parcelado", async () => {
    const { id } = await expense.create(userId, installment());
    expect(
      await expense.update(userId, id, { spent_on: "2027-01-10" }),
    ).toMatchObject({ spent_on: "2027-01-10" });

    const message = "não pode estar no futuro";
    await expect(
      expense.update(userId, id, { recurrence: "mensal" }),
    ).rejects.toThrow(message);
    const { id: fixedId } = await expense.create(userId, fixed());
    await expect(
      expense.update(userId, fixedId, { spent_on: "2027-01-10" }),
    ).rejects.toThrow(message);
  });

  it("guarda o valor antigo de um fixo e aplica o novo a partir de hoje", async () => {
    const { id } = await expense.create(userId, fixed());
    const updated = await expense.update(userId, id, { amount: "1.800,00" });

    expect(updated).toMatchObject({
      description: "Aluguel",
      amount_cents: 1800_00,
    });
    const [history] = await expense.listHistoryByUser(userId);
    expect(history.amounts).toEqual([
      { amount_cents: 1500_00, effective_on: "2026-01-10" },
      { amount_cents: 1800_00, effective_on: "2026-12-14" },
    ]);
  });

  it("não cria histórico quando o valor não muda", async () => {
    const { id } = await expense.create(userId, fixed());
    await expense.update(userId, id, {
      description: "Aluguel novo",
      amount: "1500",
    });
    const [history] = await expense.listHistoryByUser(userId);
    expect(history.amounts).toHaveLength(1);
  });

  it("troca o valor de um avulso no próprio dia do gasto", async () => {
    const { id } = await expense.create(userId, oneOff());
    await expense.update(userId, id, { amount: "95,50" });
    const [history] = await expense.listHistoryByUser(userId);
    expect(history).toMatchObject({
      amount_cents: 95_50,
      amounts: [{ amount_cents: 95_50, effective_on: "2026-12-05" }],
    });
  });

  it("muda o número de parcelas e limpa ao deixar de ser parcelado", async () => {
    const { id } = await expense.create(userId, installment());
    expect(
      await expense.update(userId, id, {
        recurrence: "parcelado",
        installments: 10,
      }),
    ).toMatchObject({ installments: 10 });
    expect(
      await expense.update(userId, id, { recurrence: "mensal" }),
    ).toMatchObject({ recurrence: "mensal", installments: null });
  });

  it("recusa número de parcelas sem a recorrência", async () => {
    const { id } = await expense.create(userId, fixed());
    await expect(
      expense.update(userId, id, { installments: 3 }),
    ).rejects.toMatchObject({ name: "ValidationError" });
  });

  it("recusa quando nenhum campo é enviado", async () => {
    const { id } = await expense.create(userId, fixed());
    await expect(expense.update(userId, id, {})).rejects.toThrow(
      "Nenhum campo para atualizar",
    );
  });

  it("não altera gasto de outro usuário", async () => {
    const otherUserId = await createUser();
    const { id } = await expense.create(otherUserId, fixed());
    await expect(
      expense.update(userId, id, { amount: "1" }),
    ).rejects.toMatchObject({ name: "NotFoundError" });

    const [untouched] = await expense.listByUser(otherUserId);
    expect(untouched.amount_cents).toBe(1500_00);
  });
});

describe("remove", () => {
  it("tira o fixo da lista, mas mantém no histórico até o dia da exclusão", async () => {
    const { id } = await expense.create(userId, fixed());
    await expense.remove(userId, id);
    // 01h UTC do dia 15 ainda é dia 14 em Brasília.
    await database.query("UPDATE expenses SET deleted_at = $2 WHERE id = $1", [
      id,
      "2026-12-15T01:00:00Z",
    ]);

    expect(await expense.listByUser(userId)).toEqual([]);
    expect(await expense.listHistoryByUser(userId)).toEqual([
      expect.objectContaining({ id, ended_on: "2026-12-14" }),
    ]);
  });

  it("mantém no histórico as parcelas de um parcelado excluído", async () => {
    const { id } = await expense.create(userId, installment());
    await expense.remove(userId, id);
    expect(await expense.listByUser(userId)).toEqual([]);
    expect(await expense.listHistoryByUser(userId)).toEqual([
      expect.objectContaining({
        id,
        installments: 5,
        ended_on: expect.any(String),
        amounts: [{ amount_cents: 100_00, effective_on: "2026-11-30" }],
      }),
    ]);
  });

  it("apaga o avulso de vez", async () => {
    const { id } = await expense.create(userId, oneOff());
    await expense.remove(userId, id);
    expect(await expense.listHistoryByUser(userId)).toEqual([]);
  });

  it("não encontra um gasto já excluído ou que não existe", async () => {
    const { id } = await expense.create(userId, fixed());
    await expense.remove(userId, id);
    for (const missingId of [id, UNKNOWN_ID]) {
      await expect(expense.remove(userId, missingId)).rejects.toMatchObject({
        name: "NotFoundError",
      });
    }
  });

  it.each([
    ["fixo", fixed()],
    ["parcelado", installment()],
    ["avulso", oneOff()],
  ])("não exclui %s de outro usuário", async (_, input) => {
    const otherUserId = await createUser();
    const { id } = await expense.create(otherUserId, input);
    await expect(expense.remove(userId, id)).rejects.toMatchObject({
      name: "NotFoundError",
    });
    expect(await expense.listByUser(otherUserId)).toHaveLength(1);
  });
});

describe("listForExport", () => {
  it("traz os gastos ativos e os excluídos, só do próprio usuário", async () => {
    await expense.create(await createUser(), fixed({ description: "Alheio" }));
    await expense.create(userId, oneOff());
    const { id } = await expense.create(userId, fixed());
    await expense.remove(userId, id);

    expect(await expense.listForExport(userId)).toEqual([
      expect.objectContaining({
        description: "Cinema",
        category: "lazer",
        spent_on: "2026-12-05",
        ended_on: null,
      }),
      expect.objectContaining({
        description: "Aluguel",
        ended_on: expect.any(String),
        amounts: [{ amount_cents: 1500_00, effective_on: "2026-01-10" }],
      }),
    ]);
  });
});

describe("assertUuid", () => {
  it("aceita um UUID e trata qualquer outro id como não encontrado", () => {
    expect(() => assertUuid(UNKNOWN_ID)).not.toThrow();
    expect(() => assertUuid("123")).toThrow("Gasto não encontrado.");
  });
});

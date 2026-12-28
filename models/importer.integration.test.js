import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import database from "@/infra/database.js";
import expense from "./expense.js";
import importer from "./importer.js";

const CONTENT = [
  "date,title,amount",
  '2026-12-14,Cinemark Centro,"58,00"',
  '2026-12-08,Uber,"13,94"',
  '2026-12-08,Uber,"13,94"',
  '2026-12-07,Loja - Parcela 2/5,"112,27"',
  '2026-12-03,Pagamento recebido,"- 1.606,91"',
].join("\n");
const statement = { content: CONTENT, due_date: "2027-01-09" };

let userId;
let userCount = 0;

async function createUser() {
  userCount += 1;
  const result = await database.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ('Teste', $1, 'hash') RETURNING id`,
    [`fatura${userCount}@example.com`],
  );
  return result.rows[0].id;
}

/** Importa todos os itens que a revisão sugere como novos. */
async function importAll(input = statement) {
  const { items } = await importer.preview(userId, input);
  const selections = items
    .filter((i) => i.status === "new")
    .map(({ key }) => ({ key }));
  return importer.importItems(userId, { ...input, selections });
}

const listMonth = (month) => expense.listByUser(userId, { month });

beforeEach(async () => {
  // Só o Date: os timers do pg precisam continuar funcionando.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-16T15:00:00Z"));
  userId = await createUser();
  return () => vi.useRealTimers();
});

afterAll(() => database.getPool().end());

describe("preview", () => {
  it("não salva nada", async () => {
    const { items } = await importer.preview(userId, statement);
    expect(items).toHaveLength(5);
    expect(await expense.listHistoryByUser(userId)).toEqual([]);
  });

  it.each([
    ["ausente", undefined],
    ["inválido", "2027-02-30"],
    ["depois do próximo mês", "2027-02-01"],
  ])("recusa vencimento %s", async (_, due_date) => {
    await expect(
      importer.preview(userId, { ...statement, due_date }),
    ).rejects.toMatchObject({ name: "ValidationError" });
  });

  it("não considera os gastos de outro usuário", async () => {
    await importAll();
    const { items } = await importer.preview(await createUser(), statement);
    expect(items.filter((i) => i.status === "new")).toHaveLength(4);
  });
});

describe("importItems", () => {
  it("conta cada compra no mês dela e as parcelas no vencimento", async () => {
    const content = `${CONTENT}\n2026-11-29,Padaria,"9,50"`;
    expect(await importAll({ ...statement, content })).toEqual({
      imported: 5,
      month: "2026-12",
    });

    const november = await listMonth("2026-11");
    expect(november).toEqual([
      expect.objectContaining({ description: "Padaria", billed_on: null }),
    ]);
    const december = await listMonth("2026-12");
    expect(december.filter((e) => e.recurrence === "avulso")).toEqual([
      expect.objectContaining({
        description: "Cinemark Centro",
        amount_cents: 58_00,
        category: "lazer",
        spent_on: "2026-12-14",
        billed_on: null,
        card_due_on: "2027-01-09",
      }),
      expect.objectContaining({ description: "Uber" }),
      expect.objectContaining({ description: "Uber" }),
    ]);
    // A parcela 2/5 vence em janeiro; a 1ª venceu em dezembro.
    expect(await listMonth("2027-01")).toEqual([
      expect.objectContaining({
        description: "Loja",
        installments: 5,
        spent_on: "2026-12-09",
      }),
    ]);
  });

  it("guarda a fatura só dos avulsos, e a limpa se virar fixo", async () => {
    await importAll();
    const saved = await expense.listActiveByUser(userId);
    const [oneOff] = saved.filter((e) => e.recurrence === "avulso");
    const [parcel] = saved.filter((e) => e.recurrence === "parcelado");
    expect(parcel.card_due_on).toBeNull();
    // Editar outra coisa não perde o vencimento.
    expect(
      await expense.update(userId, oneOff.id, {
        category: "outros",
        recurrence: "avulso",
      }),
    ).toMatchObject({ card_due_on: "2027-01-09" });
    expect(
      await expense.update(userId, oneOff.id, { recurrence: "mensal" }),
    ).toMatchObject({ card_due_on: null });
  });

  it("aceita um vencimento que combina com a compra, e só em avulsos", async () => {
    await importAll();
    const saved = await expense.listActiveByUser(userId);
    const [oneOff] = saved.filter((e) => e.recurrence === "avulso");
    const [parcel] = saved.filter((e) => e.recurrence === "parcelado");
    const set = (id, card_due_on) =>
      expense.update(userId, id, { card_due_on });

    expect(await set(oneOff.id, null)).toMatchObject({ card_due_on: null });
    expect(await set(oneOff.id, "2027-01-09")).toMatchObject({
      card_due_on: "2027-01-09",
      billed_on: null,
    });
    for (const [id, date] of [
      [oneOff.id, "2026-12-01"],
      [oneOff.id, "2027-06-09"],
      [oneOff.id, "2027-02-30"],
      [parcel.id, "2027-01-09"],
    ]) {
      await expect(set(id, date)).rejects.toMatchObject({
        name: "ValidationError",
      });
    }
  });

  it("mostra o mês da fatura quando só há parcelas", async () => {
    const content = 'date,title,amount\n2026-12-07,Loja - Parcela 2/5,"112,27"';
    expect(await importAll({ ...statement, content })).toEqual({
      imported: 1,
      month: "2027-01",
    });
  });

  it("não repete um gasto que contava no vencimento e mudou de mês", async () => {
    await importAll();
    await database.query(
      `UPDATE expenses SET billed_on = '2027-01-09'
        WHERE user_id = $1 AND recurrence = 'avulso'`,
      [userId],
    );
    const { items } = await importer.preview(userId, statement);
    expect(items.filter((i) => i.status === "new")).toEqual([]);
  });

  it("não repete os gastos ao importar a mesma fatura de novo", async () => {
    const { items } = await importer.preview(userId, statement);
    const selections = items.map(({ key }) => ({ key }));
    const input = { ...statement, selections };
    expect((await importer.importItems(userId, input)).imported).toBe(4);
    expect((await importer.importItems(userId, input)).imported).toBe(0);
    expect(await listMonth("2026-12")).toHaveLength(4);
  });

  it("não repete com duas importações ao mesmo tempo", async () => {
    const { items } = await importer.preview(userId, statement);
    const input = {
      ...statement,
      selections: items.map(({ key }) => ({ key })),
    };
    const results = await Promise.all([
      importer.importItems(userId, input),
      importer.importItems(userId, input),
    ]);
    expect(results.reduce((sum, r) => sum + r.imported, 0)).toBe(4);
  });

  it("salva só o escolhido, com a categoria e a recorrência trocadas", async () => {
    const { items } = await importer.preview(userId, statement);
    const result = await importer.importItems(userId, {
      ...statement,
      selections: [
        { key: items[0].key, category: "assinaturas", recurrence: "mensal" },
      ],
    });
    expect(result.imported).toBe(1);

    const [history] = await expense.listHistoryByUser(userId);
    expect(history).toMatchObject({
      recurrence: "mensal",
      billed_on: null,
      amounts: [{ amount_cents: 58_00, effective_on: "2026-12-14" }],
    });
  });

  it("ignora o pagamento da fatura e itens que não estão nela", async () => {
    const { items } = await importer.preview(userId, statement);
    const payment = items.find((i) => i.status === "payment");
    const result = await importer.importItems(userId, {
      ...statement,
      selections: [{ key: payment.key }, { key: "inventada" }],
    });
    expect(result.imported).toBe(0);
  });

  it("importa um nome com caractere que o banco recusa", async () => {
    const result = await importAll({
      ...statement,
      content: "date,title,amount\n2026-12-14,Loja\u0000A,10.00",
    });
    expect(result.imported).toBe(1);
    const [saved] = await listMonth("2026-12");
    expect(saved.description).toBe("Loja A");
  });

  it("não guarda nada dos itens que não foram escolhidos", async () => {
    const { items } = await importer.preview(userId, statement);
    await importer.importItems(userId, {
      ...statement,
      selections: [{ key: items[0].key }],
    });
    const { rows } = await database.query(
      "SELECT * FROM expenses WHERE user_id = $1",
      [userId],
    );
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain("Uber");
  });

  it("não salva na conta de outra pessoa", async () => {
    const otherUserId = await createUser();
    const { items } = await importer.preview(userId, statement);
    await importer.importItems(userId, {
      ...statement,
      user_id: otherUserId,
      selections: [{ key: items[0].key, user_id: otherUserId }],
    });
    expect(await expense.listHistoryByUser(otherUserId)).toEqual([]);
  });

  it("não salva nada se um dos itens for inválido", async () => {
    const { items } = await importer.preview(userId, statement);
    await expect(
      importer.importItems(userId, {
        ...statement,
        selections: [
          { key: items[0].key },
          { key: items[1].key, category: "viagem" },
        ],
      }),
    ).rejects.toThrow("Categoria inválida");
    expect(await expense.listHistoryByUser(userId)).toEqual([]);
  });

  it("recusa importar sem nenhum item escolhido", async () => {
    await expect(
      importer.importItems(userId, { ...statement, selections: [] }),
    ).rejects.toThrow("Escolha pelo menos um gasto");
  });

  it("limpa o vencimento quando o avulso vira fixo", async () => {
    await importAll();
    // Como ficavam os avulsos das importações antigas.
    const { rows } = await database.query(
      `UPDATE expenses SET billed_on = '2027-01-09'
        WHERE user_id = $1 AND recurrence = 'avulso' RETURNING id`,
      [userId],
    );
    const [oneOff] = rows;
    expect(
      await expense.update(userId, oneOff.id, { recurrence: "mensal" }),
    ).toMatchObject({ recurrence: "mensal", billed_on: null });
  });
});

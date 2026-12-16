import { describe, expect, it } from "vitest";
import { classifyItems, parseStatement } from "./statement.js";

const csv = (...lines) => ["date,title,amount", ...lines].join("\n");
const DUE = "2027-01-09";

describe("parseStatement", () => {
  it("lê compra, parcela e pagamento", () => {
    expect(
      parseStatement(
        csv(
          '2026-12-15,Mercado Exemplo,"1.011,99"',
          '2026-12-07,Loja *Exemplo - Parcela 2/5,"112,27"',
          '2026-12-03,Pagamento recebido,"- 1.606,91"',
        ),
      ),
    ).toEqual([
      {
        date: "2026-12-15",
        description: "Mercado Exemplo",
        number: null,
        installments: null,
        amount_cents: 1011_99,
      },
      {
        date: "2026-12-07",
        description: "Loja *Exemplo",
        number: 2,
        installments: 5,
        amount_cents: 112_27,
      },
      {
        date: "2026-12-03",
        description: "Pagamento recebido",
        number: null,
        installments: null,
        amount_cents: -1606_91,
      },
    ]);
  });

  it("aceita valor com ponto, BOM, CRLF, coluna extra e aspas no nome", () => {
    const content =
      '\uFEFFdate,category,title,amount\r\n2026-12-01,casa,"Loja ""A"", Centro",112.27\r\n';
    expect(parseStatement(content)).toEqual([
      expect.objectContaining({
        description: 'Loja "A", Centro',
        amount_cents: 112_27,
      }),
    ]);
  });

  it("tira caracteres de controle do nome", () => {
    const [item] = parseStatement(csv("2026-12-01,Loja\u0000 A\u0007,10.00"));
    expect(item.description).toBe("Loja  A");
  });

  it("não trata como parcela uma numeração impossível", () => {
    const [item] = parseStatement(csv("2026-12-01,Loja - Parcela 6/5,10.00"));
    expect(item).toMatchObject({
      description: "Loja - Parcela 6/5",
      installments: null,
    });
  });

  it.each([
    ["vazio", "", "está vazio"],
    ["ausente", undefined, "está vazio"],
    ["de outro formato", "Data,Valor\n01/12/2026,10", "não parece uma fatura"],
    ["sem itens", csv(), "não tem nenhum gasto"],
    ["com data inválida", csv("01/12/2026,Loja,10.00"), "item 1 da fatura"],
    [
      "com valor inválido",
      csv("2026-12-01,Loja,10.00", "2026-12-01,Loja,abc"),
      "item 2 da fatura",
    ],
    ["grande demais", csv("a".repeat(500_001)), "grande demais"],
  ])("recusa arquivo %s", (_, content, message) => {
    expect(() => parseStatement(content)).toThrowError(
      expect.objectContaining({
        name: "ValidationError",
        message: expect.stringContaining(message),
      }),
    );
  });
});

describe("classifyItems", () => {
  let nextId = 0;
  const saved = (overrides) => ({
    id: ++nextId,
    description: "Gasto",
    amount_cents: 10_00,
    category: "outros",
    kind: "desejo",
    recurrence: "avulso",
    installments: null,
    spent_on: "2026-12-01",
    import_key: null,
    ...overrides,
  });
  const classify = (lines, expenses = [], dueDate = DUE) =>
    classifyItems({ items: parseStatement(csv(...lines)), dueDate, expenses });

  it("sugere avulso no dia da compra, com a categoria da loja", () => {
    expect(classify(["2026-12-14,Cinemark Centro,58.00"])).toEqual([
      expect.objectContaining({
        status: "new",
        recurrence: "avulso",
        spent_on: "2026-12-14",
        category: "lazer",
        kind: "desejo",
      }),
    ]);
  });

  it("calcula a data da 1ª parcela a partir do vencimento", () => {
    expect(classify(["2026-12-02,Loja - Parcela 9/12,13.90"])).toEqual([
      expect.objectContaining({
        status: "new",
        recurrence: "parcelado",
        installments: 12,
        installment_number: 9,
        spent_on: "2026-05-09",
      }),
    ]);
  });

  it("separa o pagamento da fatura dos estornos", () => {
    const items = classify([
      "2026-12-03,Pagamento recebido,-100.00",
      "2026-12-03,Loja,-20.00",
    ]);
    expect(items.map((i) => i.status)).toEqual(["payment", "refund"]);
  });

  it("aceita compras iguais no mesmo dia e reconhece cada uma depois", () => {
    const lines = ["2026-12-08,Uber,13.94", "2026-12-08,Uber,13.94"];
    const [first, second] = classify(lines);
    expect([first.status, second.status]).toEqual(["new", "new"]);
    expect(first.key).not.toBe(second.key);

    const again = classify(lines, [
      saved({ import_key: first.key, spent_on: "2026-12-08" }),
    ]);
    expect(again.map((i) => i.status)).toEqual(["imported", "new"]);
  });

  it("reconhece na próxima fatura a compra parcelada já importada", () => {
    const [first] = classify(["2026-12-07,Loja - Parcela 1/5,112.27"]);
    const [second] = classify(
      ["2027-01-07,Loja - Parcela 2/5,112.27"],
      [saved({ import_key: first.key })],
      "2027-02-09",
    );
    expect(second.status).toBe("imported");
  });

  it("reconhece o parcelado cadastrado à mão, mesmo com centavos de diferença", () => {
    const perfume = saved({
      description: "Perfume",
      recurrence: "parcelado",
      installments: 5,
      amount_cents: 112_27,
      spent_on: "2027-01-11",
    });
    const line = (amount, parcela = "1/5") =>
      `2026-12-07,Loja - Parcela ${parcela},${amount}`;

    expect(classify([line("112.29")], [perfume])[0]).toMatchObject({
      status: "existing",
      match: "Perfume",
    });
    expect(classify([line("120.00")], [perfume])[0].status).toBe("new");
    expect(classify([line("112.27", "1/6")], [perfume])[0].status).toBe("new");
    expect(classify([line("112.27", "2/5")], [perfume])[0].status).toBe("new");
  });

  it("reconhece os gastos fixos pelo nome ou por parte dele e o valor", () => {
    const fixed = [
      saved({
        description: "Youtube Premium",
        recurrence: "mensal",
        amount_cents: 26_90,
      }),
      saved({
        description: "Prime video",
        recurrence: "mensal",
        amount_cents: 13_90,
      }),
    ];
    const status = (line) => classify([line], fixed)[0].status;

    // Nome inteiro: vale mesmo depois de um reajuste.
    expect(status("2026-12-09,Google Youtubepremium,29.90")).toBe("existing");
    // Só parte do nome: o valor precisa ser igual.
    expect(status("2026-12-02,Amazon Prime - Parcela 9/12,13.90")).toBe(
      "existing",
    );
    expect(status("2026-12-02,Amazon Prime,19.90")).toBe("new");
  });

  it("usa cada gasto cadastrado uma vez só", () => {
    const manual = saved({ spent_on: "2026-12-08", amount_cents: 15_00 });
    const items = classify(
      ["2026-12-08,Uber,15.00", "2026-12-08,Uber,15.00"],
      [manual],
    );
    expect(items.map((i) => i.status)).toEqual(["existing", "new"]);
  });

  it("aprende a categoria que o usuário usou na mesma loja", () => {
    const [item] = classify(
      ["2026-12-14,Loja Qualquer,10.00"],
      [
        saved({
          description: "LOJA QUALQUER",
          category: "saude",
          kind: "necessidade",
        }),
      ],
    );
    expect(item).toMatchObject({ category: "saude", kind: "necessidade" });
  });
});

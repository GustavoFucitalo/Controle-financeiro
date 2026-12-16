import { describe, expect, it } from "vitest";
import { expensesToCsv } from "./export.js";

const expense = (overrides) => ({
  description: "Aluguel",
  amount_cents: 1800_00,
  category: "moradia",
  kind: "necessidade",
  recurrence: "mensal",
  installments: null,
  spent_on: "2026-01-10",
  billed_on: null,
  ended_on: null,
  amounts: [{ amount_cents: 1800_00, effective_on: "2026-01-10" }],
  ...overrides,
});
const lines = (expenses) => expensesToCsv(expenses).split("\r\n");

describe("expensesToCsv", () => {
  it("escreve os dados no formato do Excel em português", () => {
    const csv = expensesToCsv([
      expense({
        ended_on: "2026-12-01",
        amounts: [
          { amount_cents: 1500_00, effective_on: "2026-01-10" },
          { amount_cents: 1800_00, effective_on: "2026-07-01" },
        ],
      }),
    ]);
    expect(csv).toBe(
      '\uFEFF"Descrição";"Valor (R$)";"Categoria";"Tipo";"Recorrência";"Parcelas";"Data";"Vencimento da fatura";"Excluído em";"Valores anteriores"\r\n' +
        '"Aluguel";"1800,00";"Moradia";"Necessidade";"Fixo";"";"10/01/2026";"";"01/12/2026";"1500,00 (10/01/2026)"\r\n',
    );
  });

  it("escreve parcelas e vencimento da fatura", () => {
    const [, parcelado, avulso] = lines([
      expense({ recurrence: "parcelado", installments: 5 }),
      expense({ recurrence: "avulso", billed_on: "2027-01-09" }),
    ]);
    expect(parcelado).toContain('"Parcelado";"5";');
    expect(avulso).toContain('"Avulso";"";"10/01/2026";"09/01/2027"');
  });

  it("mantém aspas, ponto e vírgula e acentos no mesmo campo", () => {
    const [, line] = lines([expense({ description: 'Loja "Ação"; Centro' })]);
    expect(line.startsWith('"Loja ""Ação""; Centro";')).toBe(true);
  });

  it.each(["=1+1", "+55", "-10", "@SUM(A1)", " =1+1"])(
    "não deixa %j virar fórmula",
    (description) => {
      const [, line] = lines([expense({ description })]);
      expect(line.startsWith(`"'${description}";`)).toBe(true);
    },
  );

  it("escreve só o cabeçalho sem gastos", () => {
    expect(lines([])).toHaveLength(2);
  });
});

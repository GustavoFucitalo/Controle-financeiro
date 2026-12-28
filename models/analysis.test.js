import { describe, expect, it } from "vitest";
import { analyzeFinances, pickDiagnosis } from "./analysis.js";

const expense = (amountReais, kind, category = "outros") => ({
  description: `${category} ${amountReais}`,
  amount_cents: amountReais * 100,
  kind,
  category,
});

// O Intl separa "R$" do número com um espaço que não quebra linha (U+00A0).
const normalizeSpaces = (text) => text.replace(/\s/g, " ");

const findSuggestion = (analysis, text) =>
  analysis.suggestions.find((s) => s.title.includes(text));

describe("pickDiagnosis", () => {
  const month = (totalCents, balanceCents) => ({ totalCents, balanceCents });

  it("usa o próximo mês quando a fatura dele já traz mais gastos", () => {
    // Mesmo com renda maior e mais sobra em reais no próximo mês.
    const current = month(750_79, 549_21);
    const next = month(1749_96, 1750_04);
    expect(pickDiagnosis(current, next)).toBe(next);
  });

  it("usa o próximo mês quando a renda dele cai", () => {
    const current = month(750_79, 2749_21);
    const next = month(750_79, 549_21);
    expect(pickDiagnosis(current, next)).toBe(next);
  });

  it("fica no mês atual quando ele é o mais apertado ou no empate", () => {
    const current = month(900_00, 100_00);
    expect(pickDiagnosis(current, month(500_00, 500_00))).toBe(current);
    expect(pickDiagnosis(current, month(900_00, 100_00))).toBe(current);
  });
});

describe("analyzeFinances", () => {
  it("calcula totais, sobra e porcentagens da renda", () => {
    const analysis = analyzeFinances({
      incomeCents: 500_000,
      expenses: [expense(2000, "necessidade"), expense(1000, "desejo")],
    });

    expect(analysis.totalCents).toBe(300_000);
    expect(analysis.balanceCents).toBe(200_000);
    expect(analysis.percents.necessidade).toBe(40);
    expect(analysis.percents.desejo).toBe(20);
    expect(analysis.percents.poupanca).toBe(40);
  });

  it("usa 50/30/20 quando a divisão não é informada", () => {
    const analysis = analyzeFinances({ incomeCents: 100_000, expenses: [] });
    expect(analysis.targets).toEqual({
      necessidade: 50,
      desejo: 30,
      poupanca: 20,
    });
  });

  it("pede a renda quando ela não foi informada", () => {
    const analysis = analyzeFinances({ incomeCents: 0, expenses: [] });
    expect(analysis.status.level).toBe("sem_renda");
    expect(analysis.suggestions).toEqual([]);
  });

  it("marca como crítico quando os gastos passam da renda", () => {
    const analysis = analyzeFinances({
      incomeCents: 100_000,
      expenses: [expense(1200, "necessidade")],
    });
    expect(analysis.status.level).toBe("critico");
    expect(analysis.balanceCents).toBe(-200_00);
    expect(analysis.percents.poupanca).toBe(0);

    const deficit = findSuggestion(analysis, "Faltam");
    expect(deficit).toMatchObject({ priority: "alta", impactCents: 200_00 });
    expect(normalizeSpaces(deficit.title)).toBe(
      "Faltam R$ 200,00 por mês para as contas fecharem",
    );
  });

  it("só sugere pausar desejos se isso cobre o que falta", () => {
    const deficitDetail = (expenses) =>
      findSuggestion(
        analyzeFinances({ incomeCents: 1000_00, expenses }),
        "Faltam",
      ).detail;

    // Faltam R$ 200 nos dois casos.
    expect(
      deficitDetail([expense(1000, "necessidade"), expense(200, "desejo")]),
    ).toContain("dá para pausar");
    expect(
      deficitDetail([expense(1100, "necessidade"), expense(100, "desejo")]),
    ).toContain("a conta não fecharia");
  });

  it("fica em 'Atenção' quando sobra menos de 10% da renda", () => {
    const statusWithExpenses = (amountReais) =>
      analyzeFinances({
        incomeCents: 1000_00,
        expenses: [expense(amountReais, "necessidade")],
      }).status.label;

    expect(statusWithExpenses(901)).toBe("Atenção");
    expect(statusWithExpenses(900)).toBe("Quase lá");
  });

  it("calcula o excesso de cada categoria sobre a fatia de referência", () => {
    const analysis = analyzeFinances({
      incomeCents: 1000_00,
      expenses: [
        expense(250, "necessidade", "moradia"),
        expense(150, "necessidade", "moradia"),
        expense(100, "necessidade", "alimentacao"),
      ],
    });

    // Referências: moradia até 30% e alimentação até 15%.
    expect(analysis.byCategory).toEqual([
      expect.objectContaining({
        key: "moradia",
        amountCents: 400_00,
        percent: 40,
        excessCents: 100_00,
      }),
      expect.objectContaining({
        key: "alimentacao",
        amountCents: 100_00,
        percent: 10,
        excessCents: 0,
      }),
    ]);
    expect(analysis.potentialSavingsCents).toBe(100_00);
    expect(findSuggestion(analysis, "Moradia").impactCents).toBe(100_00);
    expect(findSuggestion(analysis, "Alimentação")).toBeUndefined();
  });

  it("ordena as sugestões por prioridade e depois por impacto", () => {
    const analysis = analyzeFinances({
      incomeCents: 1000_00,
      expenses: [
        expense(340, "necessidade", "moradia"), // R$ 40 acima: média
        expense(250, "necessidade", "alimentacao"), // R$ 100 acima: alta
        expense(350, "desejo", "lazer"), // R$ 250 acima: alta
      ],
    });

    expect(
      analysis.suggestions.map((s) => [s.priority, s.impactCents]),
    ).toEqual([
      ["alta", 250_00], // lazer
      ["alta", 100_00], // alimentação
      ["alta", 50_00], // desejos acima de 30%
      ["media", 40_00], // moradia
      ["media", 0], // essenciais acima de 50%
      ["baixa", 0], // pague-se primeiro
    ]);
  });

  describe("reserva de emergência", () => {
    it("soma 6 meses de necessidades e estima o prazo com a sobra", () => {
      const analysis = analyzeFinances({
        incomeCents: 5000_00,
        expenses: [expense(2000, "necessidade"), expense(1000, "desejo")],
      });
      // 6 × R$ 2.000 = R$ 12.000, guardando R$ 2.000 por mês.
      expect(analysis.emergency).toEqual({
        months: 6,
        targetCents: 12_000_00,
        monthsToReach: 6,
      });
    });

    it("arredonda o prazo para cima", () => {
      const analysis = analyzeFinances({
        incomeCents: 1700_00,
        expenses: [expense(1000, "necessidade")],
      });
      // R$ 6.000 ÷ R$ 700 = 8,57 meses.
      expect(analysis.emergency.monthsToReach).toBe(9);
    });

    it("não estima prazo quando não sobra nada", () => {
      const analysis = analyzeFinances({
        incomeCents: 1000_00,
        expenses: [expense(1000, "necessidade")],
      });
      expect(analysis.emergency.monthsToReach).toBeNull();
    });
  });

  describe("com a divisão personalizada do usuário", () => {
    // 55% necessidades, 25% desejos, 20% sobra
    const expenses = [expense(2750, "necessidade"), expense(1250, "desejo")];

    it("fica 'Quase lá' com 50/30/20, porque necessidades passam de 50%", () => {
      const analysis = analyzeFinances({ incomeCents: 500_000, expenses });
      expect(analysis.status.label).toBe("Quase lá");
      expect(analysis.status.message).toContain("50/30/20");
    });

    it("sugere reduzir desejos quando passam da meta do usuário (60/20/20)", () => {
      const analysis = analyzeFinances({
        incomeCents: 500_000,
        expenses,
        targets: { necessidade: 60, desejo: 20, poupanca: 20 },
      });
      expect(analysis.status.label).toBe("Quase lá");
      // R$ 1.250 de desejos − 20% de R$ 5.000.
      expect(findSuggestion(analysis, "estilo de vida").impactCents).toBe(
        250_00,
      );
    });

    // Gastos exatamente na meta: 55% não pode virar 55.00000000000001%.
    it("fica 'Saudável' quando a divisão do usuário comporta os gastos", () => {
      const analysis = analyzeFinances({
        incomeCents: 500_000,
        expenses,
        targets: { necessidade: 55, desejo: 25, poupanca: 20 },
      });
      expect(analysis.status.level).toBe("saudavel");
    });

    it("não acusa pouca sobra quando a meta de guardar do usuário é baixa", () => {
      // 92% gastos, 8% sobra; o usuário escolheu guardar 5%
      const analysis = analyzeFinances({
        incomeCents: 500_000,
        expenses: [expense(3600, "necessidade"), expense(1000, "desejo")],
        targets: { necessidade: 75, desejo: 20, poupanca: 5 },
      });
      expect(analysis.status.level).toBe("saudavel");
    });
  });
});

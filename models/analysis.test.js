import { describe, expect, it } from "vitest";
import { analyzeFinances } from "./analysis.js";

const expense = (amountReais, kind, category = "outros") => ({
  description: `${category} ${amountReais}`,
  amount_cents: amountReais * 100,
  kind,
  category,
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
    expect(analysis.suggestions.some((s) => s.title.startsWith("Faltam"))).toBe(
      true,
    );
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
      expect(
        analysis.suggestions.some((s) => s.title.includes("estilo de vida")),
      ).toBe(true);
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

import { describe, expect, it } from "vitest";
import {
  buildAlerts,
  changePercent,
  expensesOfMonth,
  monthOptions,
} from "./monthly.js";

const fixed = {
  id: "1",
  recurrence: "mensal",
  spent_on: "2026-10-05",
  billed_on: null,
  amount_cents: 120_00,
  ended_on: null,
  amounts: [
    { amount_cents: 100_00, effective_on: "2026-10-05" },
    { amount_cents: 120_00, effective_on: "2026-12-10" },
  ],
};
const oneOff = {
  id: "2",
  recurrence: "avulso",
  spent_on: "2026-11-20",
  billed_on: "2027-01-09",
  amount_cents: 50_00,
  ended_on: null,
  amounts: [],
};
const ofMonth = (month, extra = {}) =>
  expensesOfMonth({
    active: [fixed, oneOff],
    history: [fixed, oneOff],
    month,
    currentMonth: "2026-12",
    ...extra,
  });

describe("expensesOfMonth", () => {
  it("usa os ativos do mês atual em diante", () => {
    expect(ofMonth("2026-12")).toEqual([fixed]);
    expect(ofMonth("2027-01")).toEqual([fixed, oneOff]);
  });

  it("no passado, usa o valor da época e impede a edição", () => {
    expect(ofMonth("2026-11")).toEqual([
      { ...fixed, amount_cents: 100_00, locked: true },
    ]);
    expect(ofMonth("2026-09")).toEqual([]);
  });

  it("no passado, inclui o fixo excluído depois", () => {
    const ended = { ...fixed, ended_on: "2026-12-02" };
    expect(ofMonth("2026-11", { active: [], history: [ended] })).toHaveLength(
      1,
    );
    expect(ofMonth("2026-12", { active: [], history: [ended] })).toEqual([]);
  });
});

describe("monthOptions", () => {
  it("vai do próximo mês ao do primeiro gasto", () => {
    expect(monthOptions([fixed, oneOff], "2026-12")).toEqual([
      "2027-01",
      "2026-12",
      "2026-11",
      "2026-10",
    ]);
  });

  it("sem gastos, oferece o próximo e o atual", () => {
    expect(monthOptions([], "2026-12")).toEqual(["2027-01", "2026-12"]);
  });

  it("não passa de 24 meses para trás", () => {
    const old = { ...fixed, spent_on: "2001-01-01" };
    expect(monthOptions([old], "2026-12").at(-1)).toBe("2024-12");
  });
});

describe("changePercent", () => {
  it("compara com o mês anterior, se havia algo nele", () => {
    expect(changePercent(150, 100)).toBe(50);
    expect(changePercent(50, 100)).toBe(-50);
    expect(changePercent(50, 0)).toBeNull();
  });
});

describe("buildAlerts", () => {
  const analysis = {
    month: "2027-01",
    incomeCents: 1000_00,
    balanceCents: 100_00,
    byCategory: [{ label: "Lazer", excessCents: 0 }],
  };
  const months = [
    { month: "2027-01", balanceCents: 100_00 },
    { month: "2027-05", balanceCents: -50_00 },
  ];

  it("não avisa nada quando está tudo bem", () => {
    const projection = { months: months.slice(0, 1) };
    expect(buildAlerts({ analysis, projection })).toEqual([]);
  });

  it("avisa sobre o primeiro mês em que falta dinheiro", () => {
    const [alert] = buildAlerts({ analysis, projection: { months } });
    expect(alert.title).toBe("Pode faltar dinheiro em maio de 2027");
  });

  it("não repete o mês que já está na tela", () => {
    const alerts = buildAlerts({
      analysis: { ...analysis, month: "2027-05", balanceCents: -50_00 },
      projection: { months },
    });
    expect(alerts).toHaveLength(1);
  });

  it("junta as categorias acima da referência", () => {
    const [alert] = buildAlerts({
      analysis: {
        ...analysis,
        byCategory: [
          { label: "Lazer", excessCents: 1 },
          { label: "Compras", excessCents: 1 },
        ],
      },
      projection: { months: [] },
    });
    expect(alert).toMatchObject({
      title: "2 categorias acima da referência",
      detail: "Lazer, Compras",
    });
  });

  it("sem renda, só pede a renda", () => {
    const alerts = buildAlerts({
      analysis: { ...analysis, incomeCents: 0, balanceCents: -1 },
      projection: { months },
    });
    expect(alerts.map((a) => a.title)).toEqual(["Informe sua renda"]);
  });
});

import { describe, expect, it } from "vitest";
import {
  countsInMonth,
  estimateOneOffCents,
  groupByBalance,
  incomeInMonth,
  projectMonths,
} from "./projection.js";

const fixed = (amount_cents) => ({
  recurrence: "mensal",
  amount_cents,
  spent_on: "2026-12-08",
});
const installment = (amount_cents, installments, spent_on) => ({
  recurrence: "parcelado",
  amount_cents,
  installments,
  spent_on,
});
const oneOff = (amount_cents, spent_on, billed_on = null) => ({
  recurrence: "avulso",
  amount_cents,
  spent_on,
  billed_on,
});
const benefit = {
  amount_cents: 2200_00,
  start_month: "2027-01",
  end_month: "2027-04",
};

describe("incomeInMonth", () => {
  it("soma a renda temporária só do primeiro ao último mês dela", () => {
    const income = (month) =>
      incomeInMonth({ baseCents: 1300_00, extraIncomes: [benefit], month });
    expect(
      ["2026-12", "2027-01", "2027-04", "2027-05"].map((m) => income(m)),
    ).toEqual([1300_00, 3500_00, 3500_00, 1300_00]);
  });
});

describe("countsInMonth", () => {
  it("conta o parcelado da primeira à última parcela", () => {
    const item = installment(100_00, 3, "2027-01-09");
    expect(
      ["2026-12", "2027-01", "2027-03", "2027-04"].map((m) =>
        countsInMonth(item, m),
      ),
    ).toEqual([false, true, true, false]);
  });

  it("conta o avulso do cartão no mês da fatura", () => {
    const item = oneOff(50_00, "2026-12-28", "2027-01-09");
    expect(countsInMonth(item, "2026-12")).toBe(false);
    expect(countsInMonth(item, "2027-01")).toBe(true);
  });
});

describe("estimateOneOffCents", () => {
  it("usa a média dos meses anteriores que têm avulsos", () => {
    const expenses = [
      oneOff(300_00, "2026-11-10"),
      oneOff(100_00, "2026-09-10"),
      oneOff(999_00, "2026-08-10"), // antigo demais
      oneOff(10_00, "2026-12-01"), // mês ainda incompleto
    ];
    expect(estimateOneOffCents(expenses, "2026-12")).toBe(200_00);
  });

  it("sem meses anteriores, usa o maior entre o mês atual e a próxima fatura", () => {
    const expenses = [
      oneOff(20_00, "2026-12-05"),
      oneOff(809_12, "2026-12-28", "2027-01-09"),
    ];
    expect(estimateOneOffCents(expenses, "2026-12")).toBe(809_12);
    expect(estimateOneOffCents([], "2026-12")).toBe(0);
  });
});

describe("groupByBalance", () => {
  it("junta só os meses seguidos com a mesma sobra", () => {
    const months = [100, 100, -50, 100].map((balanceCents, i) => ({
      month: `2027-0${i + 1}`,
      balanceCents,
    }));
    expect(groupByBalance(months)).toEqual([
      { start: "2027-01", end: "2027-02", balanceCents: 100 },
      { start: "2027-03", end: "2027-03", balanceCents: -50 },
      { start: "2027-04", end: "2027-04", balanceCents: 100 },
    ]);
  });
});

describe("projectMonths", () => {
  const project = (overrides) =>
    projectMonths({
      baseCents: 1300_00,
      extraIncomes: [benefit],
      expenses: [
        fixed(750_79),
        installment(112_27, 5, "2027-01-09"),
        installment(77_78, 3, "2027-01-09"),
        oneOff(809_12, "2026-12-28", "2027-01-09"),
      ],
      currentMonth: "2026-12",
      count: 6,
      ...overrides,
    });

  it("mostra a sobra virando falta quando a renda temporária acaba", () => {
    const { months } = project();
    expect(months.map((m) => [m.month, m.balanceCents])).toEqual([
      ["2027-01", 1750_04],
      ["2027-02", 1750_04],
      ["2027-03", 1750_04],
      ["2027-04", 1827_82],
      ["2027-05", -372_18],
      ["2027-06", -259_91],
    ]);
  });

  it("usa o que já está na fatura quando passa da estimativa", () => {
    const { estimateCents, months } = project({
      expenses: [
        oneOff(100_00, "2026-11-10"),
        oneOff(400_00, "2026-12-20", "2027-01-09"),
      ],
      count: 2,
    });
    expect(estimateCents).toBe(100_00);
    expect(months.map((m) => m.oneOffCents)).toEqual([400_00, 100_00]);
  });
});

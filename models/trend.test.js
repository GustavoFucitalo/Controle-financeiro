import { describe, expect, it } from "vitest";
import {
  amountOn,
  buildSpendingTrend,
  buildSpendingTrends,
  TREND_RANGES,
} from "./trend.js";

const range = (key) => TREND_RANGES.find((r) => r.key === key);
// 14/12/2026 às 12h em Brasília.
const NOW = new Date("2026-12-14T15:00:00Z");

/** Gasto do histórico com um único valor desde `spent_on`. */
const item = (spent_on, cents, extra = {}) => ({
  spent_on,
  ended_on: null,
  amounts: [{ amount_cents: cents, effective_on: spent_on }],
  ...extra,
});

describe("amountOn", () => {
  const aluguel = item("2026-01-10", 1500_00, {
    amounts: [
      { amount_cents: 1500_00, effective_on: "2026-01-10" },
      { amount_cents: 1800_00, effective_on: "2026-07-01" },
    ],
  });

  it("é zero antes da data do gasto", () => {
    expect(amountOn(aluguel, "2026-01-09")).toBe(0);
  });

  it("usa o valor que valia em cada época", () => {
    expect(amountOn(aluguel, "2026-01-10")).toBe(1500_00);
    expect(amountOn(aluguel, "2026-06-30")).toBe(1500_00);
    expect(amountOn(aluguel, "2026-07-01")).toBe(1800_00);
  });

  it("para de contar no dia em que o gasto foi excluído", () => {
    const excluido = { ...aluguel, ended_on: "2026-09-15" };
    expect(amountOn(excluido, "2026-09-14")).toBe(1800_00);
    expect(amountOn(excluido, "2026-09-15")).toBe(0);
  });

  it("usa o primeiro valor se a data do gasto foi antecipada", () => {
    expect(amountOn({ ...aluguel, spent_on: "2025-12-01" }, "2025-12-20")).toBe(
      1500_00,
    );
  });
});

describe("buildSpendingTrend", () => {
  it("soma os gastos mensais que valiam no fim de cada dia", () => {
    const history = [
      item("2026-12-01", 100_00),
      item("2026-12-10", 50_00),
      item("2026-12-12", 25_00),
    ];
    const trend = buildSpendingTrend(history, range("semana"), NOW);

    expect(trend.points.map((p) => p.label)).toEqual([
      "08/12",
      "09/12",
      "10/12",
      "11/12",
      "12/12",
      "13/12",
      "14/12",
    ]);
    expect(trend.points.map((p) => p.cents)).toEqual([
      100_00, 100_00, 150_00, 150_00, 175_00, 175_00, 175_00,
    ]);
    expect(trend.changeCents).toBe(75_00);
    expect(trend.changePercent).toBe(75);
  });

  it("mantém no histórico os gastos excluídos e os valores antigos", () => {
    const history = [
      item("2026-03-20", 300_00, { ended_on: "2026-08-05" }),
      item("2026-01-05", 100_00, {
        amounts: [
          { amount_cents: 100_00, effective_on: "2026-01-05" },
          { amount_cents: 200_00, effective_on: "2026-10-01" },
        ],
      }),
    ];
    const trend = buildSpendingTrend(history, range("ano"), NOW);
    const byLabel = Object.fromEntries(
      trend.points.map((p) => [p.label, p.cents]),
    );

    expect(trend.points).toHaveLength(12);
    expect(byLabel["jan/26"]).toBe(100_00);
    expect(byLabel["mar/26"]).toBe(400_00);
    expect(byLabel["jul/26"]).toBe(400_00);
    expect(byLabel["ago/26"]).toBe(100_00);
    expect(byLabel["out/26"]).toBe(200_00);
    expect(trend.points.at(-1)).toMatchObject({ label: "dez/26" });
  });

  it("não calcula variação em % sem gastos no início do período", () => {
    const trend = buildSpendingTrend(
      [item("2026-12-02", 10_00)],
      range("ano"),
      NOW,
    );
    expect(trend.changePercent).toBeNull();
  });

  it("monta semanas que terminam hoje no filtro semestral", () => {
    const trend = buildSpendingTrend([], range("semestre"), NOW);
    expect(trend.points).toHaveLength(26);
    expect(trend.points.at(-1).title).toBe("Semana de 08/12 a 14/12/2026");
    expect(trend.points.at(-2).label).toBe("07/12");
  });

  it("usa o dia de Brasília para decidir qual é hoje", () => {
    // 01h UTC do dia 15 ainda é 22h do dia 14 em Brasília.
    const trend = buildSpendingTrend(
      [item("2026-12-15", 10_00)],
      range("semana"),
      new Date("2026-12-15T01:00:00Z"),
    );
    expect(trend.points.at(-1).label).toBe("14/12");
    expect(trend.endCents).toBe(0);
  });
});

describe("buildSpendingTrends", () => {
  it("devolve uma série por filtro, com a quantidade certa de pontos", () => {
    const trends = buildSpendingTrends([], NOW);
    expect(trends.map((t) => [t.key, t.points.length])).toEqual([
      ["semana", 7],
      ["mes", 30],
      ["semestre", 26],
      ["ano", 12],
      ["5anos", 60],
    ]);
  });
});

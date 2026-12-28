import { describe, expect, it } from "vitest";
import { buildCardBill } from "./card-bill.js";

const purchase = (amount_cents, spent_on, card_due_on = null, extra = {}) => ({
  recurrence: "avulso",
  amount_cents,
  spent_on,
  card_due_on,
  billed_on: null,
  ...extra,
});
const bill = (month, incomeCents, totalCents, expenses) =>
  buildCardBill({ expenses, analysis: { month, incomeCents, totalCents } });

describe("buildCardBill", () => {
  const december = [
    purchase(800_00, "2026-12-20", "2027-01-09"),
    purchase(9_12, "2026-12-28", "2027-01-09"),
  ];

  it("no mês do vencimento, tira da renda as compras do mês anterior", () => {
    expect(bill("2027-01", 3500_00, 940_84, december)).toEqual({
      month: "2027-01",
      incomeCents: 3500_00,
      due: { cents: 809_12, dueOn: "2027-01-09" },
      later: { cents: 0, dueOn: null },
      otherCents: 940_84,
      leftCents: 1750_04,
    });
  });

  it("no mês da compra, ela ainda não saiu da conta", () => {
    expect(bill("2026-12", 1300_00, 1559_91, december)).toMatchObject({
      due: { cents: 0 },
      later: { cents: 809_12, dueOn: "2027-01-09" },
      otherCents: 750_79,
      leftCents: 549_21,
    });
  });

  it("não desconta duas vezes o que foi comprado e pago no mesmo mês", () => {
    const same = [purchase(100_00, "2027-01-02", "2027-01-09")];
    expect(bill("2027-01", 1000_00, 300_00, same)).toMatchObject({
      due: { cents: 100_00 },
      otherCents: 200_00,
      leftCents: 700_00,
    });
    // Importação antiga: conta no vencimento.
    const old = [
      purchase(100_00, "2026-12-20", "2027-01-09", { billed_on: "2027-01-09" }),
    ];
    expect(bill("2027-01", 1000_00, 300_00, old).leftCents).toBe(700_00);
  });

  it("fica negativo quando a fatura não cabe na renda", () => {
    expect(bill("2027-01", 500_00, 100_00, december).leftCents).toBe(-409_12);
  });

  it("não informa um vencimento quando há mais de um", () => {
    const two = [...december, purchase(1_00, "2026-12-29", "2027-02-09")];
    expect(bill("2026-12", 0, 810_12, two).later).toEqual({
      cents: 810_12,
      dueOn: null,
    });
  });

  it("não aparece sem compras no cartão", () => {
    const cash = [purchase(50_00, "2027-01-02")];
    expect(bill("2027-01", 1000_00, 50_00, cash)).toBeNull();
    expect(bill("2027-03", 1000_00, 0, december)).toBeNull();
  });
});

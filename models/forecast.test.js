import { describe, expect, it } from "vitest";
import { forecastMonth } from "./forecast.js";

const expense = (recurrence, amount_cents) => ({ recurrence, amount_cents });

describe("forecastMonth", () => {
  it("soma fixos e parcelas e desconta da renda", () => {
    expect(
      forecastMonth({
        incomeCents: 1300_00,
        expenses: [
          expense("mensal", 330_00),
          expense("mensal", 110_00),
          expense("parcelado", 112_27),
          expense("parcelado", 77_78),
        ],
      }),
    ).toEqual({
      fixedCents: 440_00,
      installmentCents: 190_05,
      oneOffCents: 0,
      totalCents: 630_05,
      balanceCents: 669_95,
    });
  });

  it("soma os avulsos que já estão na fatura", () => {
    const forecast = forecastMonth({
      incomeCents: 1000_00,
      expenses: [expense("mensal", 100_00), expense("avulso", 50_00)],
    });
    expect(forecast).toMatchObject({ oneOffCents: 50_00, totalCents: 150_00 });
  });

  it("mostra sobra negativa quando o comprometido passa da renda", () => {
    const forecast = forecastMonth({
      incomeCents: 100_00,
      expenses: [expense("parcelado", 150_00)],
    });
    expect(forecast.balanceCents).toBe(-50_00);
  });

  it("não prevê a sobra sem renda informada", () => {
    const forecast = forecastMonth({
      incomeCents: 0,
      expenses: [expense("mensal", 100_00)],
    });
    expect(forecast).toMatchObject({ totalCents: 100_00, balanceCents: null });
  });
});

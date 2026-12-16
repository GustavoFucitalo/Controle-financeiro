import { describe, expect, it } from "vitest";
import {
  installmentNumber,
  lastInstallmentMonth,
  maxSpentOn,
  validateInstallments,
} from "./installments.js";

describe("validateInstallments", () => {
  it("aceita números inteiros, também como texto", () => {
    expect(validateInstallments(5)).toBe(5);
    expect(validateInstallments("12")).toBe(12);
  });

  it("aceita de 2 a 420 parcelas", () => {
    expect(validateInstallments(2)).toBe(2);
    expect(validateInstallments(420)).toBe(420);
  });

  it.each([
    ["uma parcela só", 1],
    ["acima do limite", 421],
    ["negativo", -5],
    ["decimal", 2.5],
    ["texto", "5x"],
    ["vazio", ""],
    ["nulo", null],
    ["ausente", undefined],
  ])("recusa %s", (_, input) => {
    expect(() => validateInstallments(input)).toThrowError(
      expect.objectContaining({
        name: "ValidationError",
        message: "O número de parcelas não é válido.",
      }),
    );
  });
});

describe("maxSpentOn", () => {
  it("aceita data futura só no parcelado, até 12 meses à frente", () => {
    expect(maxSpentOn("parcelado", "2026-12-14")).toBe("2027-12-31");
    expect(maxSpentOn("mensal", "2026-12-14")).toBe("2026-12-14");
    expect(maxSpentOn("avulso", "2026-12-14")).toBe("2026-12-14");
  });
});

describe("meses das parcelas", () => {
  // Perfume em 5x: nov, dez, jan, fev e mar.
  const perfume = { spent_on: "2026-11-30", installments: 5 };

  it("encontra o mês da última parcela, virando o ano", () => {
    expect(lastInstallmentMonth(perfume)).toBe("2027-03");
  });

  it("numera a parcela de cada mês", () => {
    expect(installmentNumber(perfume, "2026-10")).toBe(0);
    expect(installmentNumber(perfume, "2026-11")).toBe(1);
    expect(installmentNumber(perfume, "2026-12")).toBe(2);
    expect(installmentNumber(perfume, "2027-03")).toBe(5);
  });
});

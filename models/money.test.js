import { describe, expect, it } from "vitest";
import { ValidationError } from "./errors.js";
import { centsToInput, formatBRL, parseToCents } from "./money.js";

// O Intl separa "R$" do número com um espaço que não quebra linha (U+00A0).
const normalizeSpaces = (text) => text.replace(/\s/g, " ");

describe("parseToCents", () => {
  it.each([
    ["inteiro", "50", 50_00],
    ["vírgula decimal", "1234,56", 1234_56],
    ["uma casa decimal", "12,5", 12_50],
    ["milhar com ponto e vírgula decimal", "1.234,56", 1234_56],
    ["formato americano", "1,234.56", 1234_56],
    ["vários pontos de milhar", "1.234.567,89", 1_234_567_89],
    ["ponto de milhar sem centavos", "1.234", 1234_00],
    ["ponto decimal", "1234.56", 1234_56],
    ["símbolo e espaços", " R$ 1.500,00 ", 1500_00],
  ])("converte texto com %s", (_, text, cents) => {
    expect(parseToCents(text)).toBe(cents);
  });

  it("converte números, sem sobra de ponto flutuante", () => {
    expect(parseToCents(99.9)).toBe(99_90);
    // 19.99 * 100 = 1998.9999999999998
    expect(parseToCents(19.99)).toBe(19_99);
  });

  it.each([
    ["texto", "abc"],
    ["vazio", ""],
    ["duas vírgulas", "1,2,3"],
    ["três casas, que poderiam ser milhar", "1,234"],
    ["número com letras", "12abc"],
    ["ausente", undefined],
    ["nulo", null],
    ["infinito", Infinity],
  ])("recusa valor %s", (_, input) => {
    expect(() => parseToCents(input)).toThrowError(
      expect.objectContaining({
        name: "ValidationError",
        message: "O valor informado não é um número válido.",
      }),
    );
  });

  it("recusa zero e negativos", () => {
    const message = "O valor precisa ser maior que zero.";
    expect(() => parseToCents("0")).toThrow(message);
    expect(() => parseToCents("0,001")).toThrow(message);
    expect(() => parseToCents("-10")).toThrow(message);
  });

  it("aceita zero, mas não negativos, com allowZero", () => {
    expect(parseToCents("0", { allowZero: true })).toBe(0);
    expect(() => parseToCents("-10", { allowZero: true })).toThrow(
      ValidationError,
    );
  });

  it("aceita até R$ 1 bilhão", () => {
    expect(parseToCents("1.000.000.000,00")).toBe(1_000_000_000_00);
    expect(() => parseToCents("1.000.000.000,01")).toThrow(
      "O valor informado é grande demais.",
    );
  });

  it("usa o nome do campo na mensagem de erro", () => {
    expect(() => parseToCents("0", { field: "valor do gasto" })).toThrow(
      "O valor do gasto precisa ser maior que zero.",
    );
  });
});

describe("formatBRL", () => {
  it("formata centavos em reais", () => {
    expect(normalizeSpaces(formatBRL(1234_56))).toBe("R$ 1.234,56");
    expect(normalizeSpaces(formatBRL(5))).toBe("R$ 0,05");
  });

  it("trata valor ausente como zero", () => {
    expect(normalizeSpaces(formatBRL(null))).toBe("R$ 0,00");
  });
});

describe("centsToInput", () => {
  it("escreve o valor para o campo do formulário", () => {
    expect(centsToInput(1234_50)).toBe("1234,50");
    expect(centsToInput(undefined)).toBe("0,00");
  });

  it("volta ao mesmo valor quando o formulário é enviado", () => {
    for (const cents of [1, 99, 100_00, 1234_56, 1_000_000_00]) {
      expect(parseToCents(centsToInput(cents))).toBe(cents);
    }
  });
});

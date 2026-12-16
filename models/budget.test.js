import { describe, expect, it } from "vitest";
import {
  budgetFromUser,
  formatBudget,
  isSuggestedBudget,
  SUGGESTED_BUDGET,
  validateBudget,
} from "./budget.js";
import { ValidationError } from "./errors.js";

describe("validateBudget", () => {
  it("aceita porcentagens inteiras que somam 100", () => {
    expect(
      validateBudget({ necessidade: 60, desejo: 25, poupanca: 15 }),
    ).toEqual({ necessidade: 60, desejo: 25, poupanca: 15 });
  });

  it("aceita números vindos como texto", () => {
    expect(
      validateBudget({ necessidade: "50", desejo: "30", poupanca: "20" }),
    ).toEqual(SUGGESTED_BUDGET);
  });

  it("aceita 0% em uma das partes", () => {
    expect(
      validateBudget({ necessidade: 70, desejo: 30, poupanca: 0 }),
    ).toEqual({ necessidade: 70, desejo: 30, poupanca: 0 });
  });

  it("recusa quando a soma passa de 100 e diz quanto tirar", () => {
    expect(() =>
      validateBudget({ necessidade: 60, desejo: 30, poupanca: 20 }),
    ).toThrowError(
      expect.objectContaining({
        message: "As porcentagens somam 110%, mas precisam somar 100%.",
        action: "Tire 10% de alguma das partes.",
      }),
    );
  });

  it("recusa quando a soma fica abaixo de 100 e diz quanto falta", () => {
    expect(() =>
      validateBudget({ necessidade: 50, desejo: 30, poupanca: 15 }),
    ).toThrowError(
      expect.objectContaining({
        action: "Distribua os 5% que faltam entre as partes.",
      }),
    );
  });

  // As outras partes completam 100 sempre que dá, e a mensagem precisa ser a
  // do valor: assim a checagem da soma não esconde uma falha nesta validação.
  it.each([
    ["decimal", { necessidade: 50.5, desejo: 29.5, poupanca: 20 }],
    ["negativo", { necessidade: -10, desejo: 60, poupanca: 50 }],
    ["acima de 100", { necessidade: 101, desejo: 0, poupanca: -1 }],
    ["texto", { necessidade: "abc", desejo: 30, poupanca: 20 }],
    ["vazio", { necessidade: "", desejo: 50, poupanca: 50 }],
    ["nulo", { necessidade: null, desejo: 50, poupanca: 50 }],
    ["ausente", { desejo: 50, poupanca: 50 }],
  ])("recusa valor %s", (_, input) => {
    expect(() => validateBudget(input)).toThrowError(
      expect.objectContaining({
        name: "ValidationError",
        message: 'A porcentagem de "Necessidades" não é válida.',
      }),
    );
  });

  it("recusa entrada ausente", () => {
    expect(() => validateBudget(undefined)).toThrow(ValidationError);
  });
});

describe("budgetFromUser", () => {
  it("lê as colunas do usuário", () => {
    expect(
      budgetFromUser({
        budget_needs_percent: 55,
        budget_wants_percent: 25,
        budget_savings_percent: 20,
      }),
    ).toEqual({ necessidade: 55, desejo: 25, poupanca: 20 });
  });

  it("usa a sugestão 50/30/20 quando as colunas não vêm", () => {
    expect(budgetFromUser({})).toEqual(SUGGESTED_BUDGET);
  });
});

describe("formatBudget / isSuggestedBudget", () => {
  it("formata como 50/30/20", () => {
    expect(formatBudget(SUGGESTED_BUDGET)).toBe("50/30/20");
  });

  it("identifica a sugestão e uma divisão personalizada", () => {
    expect(isSuggestedBudget({ ...SUGGESTED_BUDGET })).toBe(true);
    expect(
      isSuggestedBudget({ necessidade: 60, desejo: 20, poupanca: 20 }),
    ).toBe(false);
  });
});

import { ValidationError } from "./errors.js";

/**
 * Divisão da renda em necessidades / desejos / guardar-investir.
 * Sem dependências de servidor: também é usado pelos componentes do navegador.
 */

/** Sugestão padrão: regra 50/30/20. */
export const SUGGESTED_BUDGET = { necessidade: 50, desejo: 30, poupanca: 20 };

export const BUDGET_PARTS = [
  { key: "necessidade", label: "Necessidades" },
  { key: "desejo", label: "Desejos" },
  { key: "poupanca", label: "Guardar / investir" },
];

/** Divisões prontas para começar. */
export const BUDGET_PRESETS = [
  { label: "Equilíbrio", budget: SUGGESTED_BUDGET },
  {
    label: "Contas pesadas",
    budget: { necessidade: 70, desejo: 20, poupanca: 10 },
  },
  {
    label: "Guardar mais",
    budget: { necessidade: 50, desejo: 20, poupanca: 30 },
  },
];

/** De onde sai (ou para onde vai) a diferença ao mudar cada parte. */
const COMPENSATION = {
  necessidade: ["desejo", "poupanca"],
  desejo: ["poupanca", "necessidade"],
  poupanca: ["desejo", "necessidade"],
};

/** Muda uma parte e compensa nas outras, para a soma continuar em 100. */
export function changeBudgetPart(budget, key, value) {
  const target = Math.min(100, Math.max(0, Math.round(value)));
  const [first, second] = COMPENSATION[key];
  const rest = 100 - target;
  const kept = Math.min(budget[second], rest);
  return { ...budget, [key]: target, [first]: rest - kept, [second]: kept };
}

/** Converte as colunas do usuário no formato usado pela análise. */
export function budgetFromUser(user) {
  return {
    necessidade: user.budget_needs_percent ?? SUGGESTED_BUDGET.necessidade,
    desejo: user.budget_wants_percent ?? SUGGESTED_BUDGET.desejo,
    poupanca: user.budget_savings_percent ?? SUGGESTED_BUDGET.poupanca,
  };
}

export function isSuggestedBudget(budget) {
  return BUDGET_PARTS.every(({ key }) => budget[key] === SUGGESTED_BUDGET[key]);
}

/** "50/30/20" */
export function formatBudget(budget) {
  return BUDGET_PARTS.map(({ key }) => budget[key]).join("/");
}

/** Valida porcentagens inteiras de 0 a 100 que somam exatamente 100. */
export function validateBudget(input) {
  const budget = {};
  for (const { key, label } of BUDGET_PARTS) {
    const raw = input?.[key];
    const value =
      typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      throw new ValidationError(
        `A porcentagem de "${label}" não é válida.`,
        "Use um número inteiro entre 0 e 100.",
      );
    }
    budget[key] = value;
  }

  const total = budget.necessidade + budget.desejo + budget.poupanca;
  if (total !== 100) {
    throw new ValidationError(
      `As porcentagens somam ${total}%, mas precisam somar 100%.`,
      total > 100
        ? `Tire ${total - 100}% de alguma das partes.`
        : `Distribua os ${100 - total}% que faltam entre as partes.`,
    );
  }
  return budget;
}

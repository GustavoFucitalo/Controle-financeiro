/**
 * Divisão da renda escolhida pelo usuário (necessidades / desejos / guardar).
 * O padrão é a regra 50/30/20; a soma precisa ser sempre 100%.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.addColumns("users", {
    budget_needs_percent: { type: "smallint", notNull: true, default: 50 },
    budget_wants_percent: { type: "smallint", notNull: true, default: 30 },
    budget_savings_percent: { type: "smallint", notNull: true, default: 20 },
  });
  pgm.addConstraint("users", "users_budget_split_check", {
    check: `budget_needs_percent BETWEEN 0 AND 100
      AND budget_wants_percent BETWEEN 0 AND 100
      AND budget_savings_percent BETWEEN 0 AND 100
      AND budget_needs_percent + budget_wants_percent + budget_savings_percent = 100`,
  });
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  pgm.dropConstraint("users", "users_budget_split_check");
  pgm.dropColumns("users", [
    "budget_needs_percent",
    "budget_wants_percent",
    "budget_savings_percent",
  ]);
};

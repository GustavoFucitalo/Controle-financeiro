/**
 * Histórico dos gastos para a evolução mensal não perder informação:
 * - `spent_on`: dia em que o gasto foi feito/começou (escolhido pelo usuário);
 * - `deleted_at`: excluir só tira o gasto da lista; no histórico ele continua
 *   contando até o dia da exclusão;
 * - `expense_amounts`: cada valor que o gasto já teve e desde quando vale,
 *   para que editar o valor não reescreva os meses anteriores.
 *
 * As datas seguem o fuso de Brasília, o mesmo usado nos gráficos.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  const today = pgm.func("(now() AT TIME ZONE 'America/Sao_Paulo')::date");

  pgm.addColumns("expenses", {
    spent_on: { type: "date" },
    deleted_at: { type: "timestamptz" },
  });
  pgm.sql(
    "UPDATE expenses SET spent_on = (created_at AT TIME ZONE 'America/Sao_Paulo')::date",
  );
  pgm.alterColumn("expenses", "spent_on", { notNull: true, default: today });

  pgm.createTable("expense_amounts", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    expense_id: {
      type: "uuid",
      notNull: true,
      references: "expenses",
      onDelete: "CASCADE",
    },
    amount_cents: { type: "bigint", notNull: true, check: "amount_cents > 0" },
    // Dia a partir do qual este valor passou a valer.
    effective_on: { type: "date", notNull: true },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });
  pgm.createIndex("expense_amounts", ["expense_id", "effective_on"]);

  // Os gastos que já existiam começam o histórico com o valor atual.
  pgm.sql(`INSERT INTO expense_amounts (expense_id, amount_cents, effective_on)
    SELECT id, amount_cents, spent_on FROM expenses`);
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  pgm.dropTable("expense_amounts");
  // Ao voltar, os gastos excluídos (que só estavam ocultos) são apagados de vez.
  pgm.sql("DELETE FROM expenses WHERE deleted_at IS NOT NULL");
  pgm.dropColumns("expenses", ["spent_on", "deleted_at"]);
};

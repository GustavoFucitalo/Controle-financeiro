/**
 * Renda temporária (ex.: um auxílio por 4 meses), somada à renda fixa do
 * usuário de `start_month` até `end_month`. Os meses são o dia 1º de cada um.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.createTable("extra_incomes", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    user_id: {
      type: "uuid",
      notNull: true,
      references: "users",
      onDelete: "CASCADE",
    },
    description: { type: "varchar(120)", notNull: true },
    amount_cents: { type: "bigint", notNull: true, check: "amount_cents > 0" },
    start_month: { type: "date", notNull: true },
    end_month: { type: "date", notNull: true },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });
  pgm.addConstraint("extra_incomes", "extra_incomes_period_check", {
    check: "end_month >= start_month",
  });
  pgm.createIndex("extra_incomes", "user_id");
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  pgm.dropTable("extra_incomes");
};

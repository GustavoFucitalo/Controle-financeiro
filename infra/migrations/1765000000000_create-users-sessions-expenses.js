/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const up = (pgm) => {
  pgm.createTable("users", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    name: { type: "varchar(80)", notNull: true },
    email: { type: "varchar(254)", notNull: true, unique: true },
    password_hash: { type: "varchar(72)", notNull: true },
    // Valores monetários sempre em centavos (inteiros) para evitar erros de arredondamento.
    monthly_income_cents: { type: "bigint", notNull: true, default: 0 },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
    updated_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  pgm.createTable("sessions", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    token: { type: "varchar(96)", notNull: true, unique: true },
    user_id: {
      type: "uuid",
      notNull: true,
      references: "users",
      onDelete: "CASCADE",
    },
    expires_at: { type: "timestamptz", notNull: true },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  pgm.createTable("expenses", {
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
    category: { type: "varchar(30)", notNull: true },
    kind: {
      type: "varchar(20)",
      notNull: true,
      check: "kind IN ('necessidade', 'desejo')",
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
    updated_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  pgm.createIndex("expenses", "user_id");
  pgm.createIndex("sessions", "user_id");
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  pgm.dropTable("expenses");
  pgm.dropTable("sessions");
  pgm.dropTable("users");
};

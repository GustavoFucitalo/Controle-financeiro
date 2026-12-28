/**
 * Metas do usuário (ex.: uma viagem): quanto quer juntar e quanto já juntou.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.createTable("goals", {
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
    name: { type: "varchar(80)", notNull: true },
    kind: { type: "varchar(20)", notNull: true },
    target_cents: { type: "bigint", notNull: true, check: "target_cents > 0" },
    saved_cents: {
      type: "bigint",
      notNull: true,
      default: 0,
      check: "saved_cents >= 0",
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
  pgm.createIndex("goals", "user_id");
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  pgm.dropTable("goals");
};

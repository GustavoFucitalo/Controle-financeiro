/**
 * Proteção das contas:
 * - `sessions.token_hash`: o banco guarda só o hash do token, então uma cópia
 *   dele não serve para entrar nas contas. Quem está logado continua logado;
 * - `login_attempts`: tentativas recentes de login, para limitar a adivinhação
 *   de senhas. `key` é um hash: não guarda e-mail nem IP.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  // Mesmo cálculo de hashToken (models/session.js).
  pgm.sql(
    "UPDATE sessions SET token = encode(sha256(convert_to(token, 'UTF8')), 'hex')",
  );
  pgm.renameColumn("sessions", "token", "token_hash");

  pgm.createTable("login_attempts", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    key: { type: "varchar(64)", notNull: true },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });
  pgm.createIndex("login_attempts", ["key", "created_at"]);
  pgm.createIndex("login_attempts", "created_at");
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  pgm.dropTable("login_attempts");
  // Não dá para voltar do hash ao token: todos precisam entrar de novo.
  pgm.sql("DELETE FROM sessions");
  pgm.renameColumn("sessions", "token_hash", "token");
};

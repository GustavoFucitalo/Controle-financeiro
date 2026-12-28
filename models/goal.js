import database from "@/infra/database.js";
import { NotFoundError, ValidationError } from "./errors.js";
import { GOAL_KINDS } from "./goal-kinds.js";
import { parseToCents } from "./money.js";

/** Metas: quanto o usuário quer juntar e quanto já juntou. */

const FIELDS = "id, name, kind, target_cents, saved_cents";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validate(input) {
  const name = String(input.name ?? "")
    .replace(/\p{Cc}+/gu, " ")
    .trim();
  if (name.length < 1 || name.length > 80) {
    throw new ValidationError(
      "O nome da meta precisa ter entre 1 e 80 caracteres.",
    );
  }
  if (!Object.hasOwn(GOAL_KINDS, input.kind)) {
    throw new ValidationError("Tipo de meta inválido.");
  }
  return {
    name,
    kind: input.kind,
    target_cents: parseToCents(input.target, { field: "valor da meta" }),
    saved_cents: parseToCents(input.saved, {
      field: "valor já guardado",
      allowZero: true,
    }),
  };
}

function assertUuid(id) {
  if (!UUID_RE.test(String(id)))
    throw new NotFoundError("Meta não encontrada.");
}

async function listByUser(userId) {
  const result = await database.query(
    `SELECT ${FIELDS} FROM goals WHERE user_id = $1 ORDER BY created_at, id`,
    [userId],
  );
  return result.rows;
}

async function create(userId, input) {
  const { name, kind, target_cents, saved_cents } = validate(input);
  const result = await database.query(
    `INSERT INTO goals (user_id, name, kind, target_cents, saved_cents)
     VALUES ($1, $2, $3, $4, $5) RETURNING ${FIELDS}`,
    [userId, name, kind, target_cents, saved_cents],
  );
  return result.rows[0];
}

/** Substitui todos os campos da meta. */
async function update(userId, id, input) {
  assertUuid(id);
  const { name, kind, target_cents, saved_cents } = validate(input);
  const result = await database.query(
    `UPDATE goals
        SET name = $3, kind = $4, target_cents = $5, saved_cents = $6, updated_at = now()
      WHERE id = $1 AND user_id = $2 RETURNING ${FIELDS}`,
    [id, userId, name, kind, target_cents, saved_cents],
  );
  if (result.rowCount === 0) throw new NotFoundError("Meta não encontrada.");
  return result.rows[0];
}

async function remove(userId, id) {
  assertUuid(id);
  const result = await database.query(
    "DELETE FROM goals WHERE id = $1 AND user_id = $2",
    [id, userId],
  );
  if (result.rowCount === 0) throw new NotFoundError("Meta não encontrada.");
}

const goal = { listByUser, create, update, remove };

export default goal;

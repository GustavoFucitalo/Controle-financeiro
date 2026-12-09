import database from "@/infra/database.js";
import { CATEGORIES, CATEGORY_KEYS, KINDS } from "./categories.js";
import { NotFoundError, ValidationError } from "./errors.js";
import { parseToCents } from "./money.js";

const FIELDS =
  "id, description, amount_cents, category, kind, created_at, updated_at";

function validate(input, { partial = false } = {}) {
  const data = {};

  if (!partial || input.description !== undefined) {
    const description = String(input.description ?? "").trim();
    if (description.length < 1 || description.length > 120) {
      throw new ValidationError(
        "A descrição precisa ter entre 1 e 120 caracteres.",
      );
    }
    data.description = description;
  }

  if (!partial || input.amount !== undefined) {
    data.amount_cents = parseToCents(input.amount, { field: "valor do gasto" });
  }

  if (!partial || input.category !== undefined) {
    if (!CATEGORY_KEYS.includes(input.category)) {
      throw new ValidationError("Categoria inválida.");
    }
    data.category = input.category;
  }

  if (!partial || input.kind !== undefined) {
    const kind = input.kind ?? CATEGORIES[data.category]?.kind;
    if (!Object.hasOwn(KINDS, kind)) {
      throw new ValidationError(
        "Tipo de gasto inválido (use 'necessidade' ou 'desejo').",
      );
    }
    data.kind = kind;
  }

  return data;
}

async function listByUser(userId) {
  const result = await database.query(
    `SELECT ${FIELDS} FROM expenses WHERE user_id = $1 ORDER BY amount_cents DESC, created_at DESC`,
    [userId],
  );
  return result.rows;
}

async function create(userId, input) {
  const data = validate(input);
  const result = await database.query(
    `INSERT INTO expenses (user_id, description, amount_cents, category, kind)
     VALUES ($1, $2, $3, $4, $5) RETURNING ${FIELDS}`,
    [userId, data.description, data.amount_cents, data.category, data.kind],
  );
  return result.rows[0];
}

async function update(userId, id, input) {
  const data = validate(input, { partial: true });
  const entries = Object.entries(data);
  if (entries.length === 0) {
    throw new ValidationError("Nenhum campo para atualizar foi enviado.");
  }

  const sets = entries.map(([column], i) => `${column} = $${i + 3}`);
  const result = await database.query(
    `UPDATE expenses SET ${sets.join(", ")}, updated_at = now()
      WHERE id = $1 AND user_id = $2 RETURNING ${FIELDS}`,
    [id, userId, ...entries.map(([, value]) => value)],
  );
  if (result.rowCount === 0) throw new NotFoundError("Gasto não encontrado.");
  return result.rows[0];
}

async function remove(userId, id) {
  const result = await database.query(
    "DELETE FROM expenses WHERE id = $1 AND user_id = $2",
    [id, userId],
  );
  if (result.rowCount === 0) throw new NotFoundError("Gasto não encontrado.");
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertUuid(id) {
  if (!UUID_RE.test(String(id)))
    throw new NotFoundError("Gasto não encontrado.");
}

const expense = { listByUser, create, update, remove };

export default expense;

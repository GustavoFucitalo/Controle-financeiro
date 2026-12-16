import database from "@/infra/database.js";
import { CATEGORIES, CATEGORY_KEYS, KINDS } from "./categories.js";
import { isValidISODate, TIME_ZONE, toLocalISODate } from "./dates.js";
import { NotFoundError, ValidationError } from "./errors.js";
import { parseToCents } from "./money.js";

const FIELDS = `id, description, amount_cents, category, kind,
  to_char(spent_on, 'YYYY-MM-DD') AS spent_on, created_at, updated_at`;

function validateSpentOn(value, today) {
  if (!isValidISODate(value)) {
    throw new ValidationError("Informe uma data válida para o gasto.");
  }
  if (value > today) {
    throw new ValidationError("A data do gasto não pode estar no futuro.");
  }
  if (value < "1900-01-01") {
    throw new ValidationError("A data do gasto é antiga demais.");
  }
  return value;
}

function validate(input, { partial = false, today = toLocalISODate() } = {}) {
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

  // Sem data, o gasto vale a partir de hoje.
  if (!partial || input.spent_on !== undefined) {
    data.spent_on = validateSpentOn(input.spent_on ?? today, today);
  }

  return data;
}

/** Gastos atuais (os excluídos ficam só no histórico). */
async function listByUser(userId) {
  const result = await database.query(
    `SELECT ${FIELDS} FROM expenses
      WHERE user_id = $1 AND deleted_at IS NULL
      ORDER BY amount_cents DESC, created_at DESC`,
    [userId],
  );
  return result.rows;
}

/**
 * Todos os gastos, inclusive os excluídos, com os valores que cada um já teve:
 * a base da evolução mensal. `ended_on` é o dia da exclusão (ou null).
 */
async function listHistoryByUser(userId) {
  const result = await database.query(
    `SELECT e.id,
            to_char(e.spent_on, 'YYYY-MM-DD') AS spent_on,
            to_char((e.deleted_at AT TIME ZONE $2)::date, 'YYYY-MM-DD') AS ended_on,
            COALESCE(
              (SELECT json_agg(
                        json_build_object(
                          'amount_cents', a.amount_cents,
                          'effective_on', to_char(a.effective_on, 'YYYY-MM-DD'))
                        ORDER BY a.effective_on, a.created_at)
                 FROM expense_amounts a
                WHERE a.expense_id = e.id),
              json_build_array(
                json_build_object(
                  'amount_cents', e.amount_cents,
                  'effective_on', to_char(e.spent_on, 'YYYY-MM-DD')))
            ) AS amounts
       FROM expenses e
      WHERE e.user_id = $1`,
    [userId, TIME_ZONE],
  );
  return result.rows;
}

async function create(userId, input) {
  const data = validate(input);
  // Uma única instrução: o gasto e o primeiro valor do histórico entram juntos.
  const result = await database.query(
    `WITH created AS (
       INSERT INTO expenses (user_id, description, amount_cents, category, kind, spent_on)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${FIELDS}
     ), history AS (
       INSERT INTO expense_amounts (expense_id, amount_cents, effective_on)
       SELECT id, amount_cents, $6 FROM created
     )
     SELECT * FROM created`,
    [
      userId,
      data.description,
      data.amount_cents,
      data.category,
      data.kind,
      data.spent_on,
    ],
  );
  return result.rows[0];
}

async function update(userId, id, input) {
  const today = toLocalISODate();
  const data = validate(input, { partial: true, today });
  const entries = Object.entries(data);
  if (entries.length === 0) {
    throw new ValidationError("Nenhum campo para atualizar foi enviado.");
  }

  // Se o valor mudou, registra o novo valor a partir de hoje: os meses
  // anteriores continuam com o valor antigo na evolução mensal.
  const sets = entries.map(([column], i) => `${column} = $${i + 4}`);
  const result = await database.query(
    `WITH updated AS (
       UPDATE expenses SET ${sets.join(", ")}, updated_at = now()
        WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
        RETURNING ${FIELDS}
     ), history AS (
       INSERT INTO expense_amounts (expense_id, amount_cents, effective_on)
       SELECT u.id, u.amount_cents, $3 FROM updated u
        WHERE u.amount_cents IS DISTINCT FROM (
          SELECT a.amount_cents FROM expense_amounts a
           WHERE a.expense_id = u.id
           ORDER BY a.effective_on DESC, a.created_at DESC
           LIMIT 1)
     )
     SELECT * FROM updated`,
    [id, userId, today, ...entries.map(([, value]) => value)],
  );
  if (result.rowCount === 0) throw new NotFoundError("Gasto não encontrado.");
  return result.rows[0];
}

/** Exclui da lista, mas mantém o gasto no histórico até hoje. */
async function remove(userId, id) {
  const result = await database.query(
    `UPDATE expenses SET deleted_at = now(), updated_at = now()
      WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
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

const expense = { listByUser, listHistoryByUser, create, update, remove };

export default expense;

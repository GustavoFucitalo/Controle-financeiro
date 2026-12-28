import database from "@/infra/database.js";
import { CATEGORIES, CATEGORY_KEYS, KINDS, RECURRENCES } from "./categories.js";
import {
  isValidISODate,
  isValidMonth,
  monthBounds,
  monthOf,
  TIME_ZONE,
  shiftDate,
  toLocalISODate,
} from "./dates.js";
import { NotFoundError, ValidationError } from "./errors.js";
import {
  MAX_MONTHS_AHEAD,
  maxSpentOn,
  validateInstallments,
} from "./installments.js";
import { parseToCents } from "./money.js";
import { isUuid } from "./uuid.js";

const FIELDS = `id, description, amount_cents, category, kind, recurrence, installments,
  to_char(spent_on, 'YYYY-MM-DD') AS spent_on,
  to_char(billed_on, 'YYYY-MM-DD') AS billed_on,
  to_char(card_due_on, 'YYYY-MM-DD') AS card_due_on, created_at, updated_at`;

/**
 * Dia em que o avulso conta: o do gasto. Os de faturas importadas antes de
 * 28/12/2026 podem ter `billed_on`, e então contam no vencimento.
 */
const ONE_OFF_DAY = "COALESCE(expenses.billed_on, expenses.spent_on)";

/** Até quantos meses depois da compra a fatura pode vencer. */
const MAX_MONTHS_TO_DUE = 2;

function validateSpentOn(value, { recurrence, today }) {
  if (!isValidISODate(value)) {
    throw new ValidationError("Informe uma data válida para o gasto.");
  }
  if (value > maxSpentOn(recurrence, today)) {
    throw new ValidationError(
      recurrence === "parcelado"
        ? `A 1ª parcela pode ser no máximo daqui a ${MAX_MONTHS_AHEAD} meses.`
        : "A data do gasto não pode estar no futuro.",
    );
  }
  if (value < "1900-01-01") {
    throw new ValidationError("A data do gasto é antiga demais.");
  }
  return value;
}

/** Vencimento da fatura do cartão em que o avulso é pago, ou null. */
function validateCardDueOn(value, { recurrence, spentOn }) {
  if (value === null) return null;
  if (recurrence !== "avulso") {
    throw new ValidationError("Só um gasto avulso tem fatura do cartão.");
  }
  // Entre a compra e o vencimento passam no máximo dois meses.
  if (
    !isValidISODate(value) ||
    value < spentOn ||
    value > shiftDate(spentOn, MAX_MONTHS_TO_DUE)
  ) {
    throw new ValidationError(
      "O vencimento da fatura não combina com a compra.",
    );
  }
  return value;
}

/**
 * `current`: o gasto como está salvo, para validar uma atualização parcial.
 */
function validate(input, { current, today = toLocalISODate() } = {}) {
  const partial = Boolean(current);
  const data = {};

  if (!partial || input.description !== undefined) {
    // Caracteres de controle não aparecem na tela, e o banco recusa alguns.
    const description = String(input.description ?? "")
      .replace(/\p{Cc}+/gu, " ")
      .trim();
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

  // Sem recorrência informada, o gasto é fixo (como antes dos avulsos).
  if (!partial || input.recurrence !== undefined) {
    const recurrence = input.recurrence ?? "mensal";
    if (!Object.hasOwn(RECURRENCES, recurrence)) {
      throw new ValidationError(
        "Recorrência inválida (use 'mensal', 'parcelado' ou 'avulso').",
      );
    }
    data.recurrence = recurrence;
    // Só o parcelado tem parcelas: ao mudar de recorrência, o número é limpo.
    data.installments =
      recurrence === "parcelado"
        ? validateInstallments(input.installments)
        : null;
    // Só o avulso tem fatura: ao mudar de recorrência, o vencimento é limpo.
    if (recurrence !== "avulso") {
      data.billed_on = null;
      data.card_due_on = null;
    }
  } else if (input.installments !== undefined) {
    throw new ValidationError(
      "Para mudar o número de parcelas, envie também a recorrência 'parcelado'.",
    );
  }

  // Sem data, o gasto é de hoje. Mudar a recorrência confere a data de novo:
  // só o parcelado aceita data futura.
  if (
    !partial ||
    input.spent_on !== undefined ||
    input.recurrence !== undefined
  ) {
    data.spent_on = validateSpentOn(
      input.spent_on ?? current?.spent_on ?? today,
      { recurrence: data.recurrence ?? current?.recurrence, today },
    );
  }

  if (input.card_due_on !== undefined) {
    data.card_due_on = validateCardDueOn(input.card_due_on, {
      recurrence: data.recurrence ?? current?.recurrence,
      spentOn: data.spent_on ?? current?.spent_on,
    });
  }

  return data;
}

/**
 * Gastos que valem no mês "AAAA-MM" (padrão: o mês atual): os fixos ativos, os
 * parcelados com parcela naquele mês e os avulsos dele. Os excluídos ficam só
 * no histórico.
 */
async function listByUser(userId, { month = monthOf(toLocalISODate()) } = {}) {
  if (!isValidMonth(month)) {
    throw new ValidationError("Mês inválido (use o formato AAAA-MM).");
  }
  const { start, next } = monthBounds(month);
  const result = await database.query(
    `SELECT ${FIELDS} FROM expenses
      WHERE user_id = $1 AND deleted_at IS NULL
        AND (recurrence = 'mensal'
             OR (recurrence = 'avulso' AND ${ONE_OFF_DAY} >= $2 AND ${ONE_OFF_DAY} < $3)
             OR (recurrence = 'parcelado' AND spent_on < $3
                 AND date_trunc('month', spent_on::timestamp)
                     + make_interval(months => installments) > $2))
      ORDER BY CASE WHEN recurrence = 'avulso' THEN spent_on END DESC NULLS FIRST,
               amount_cents DESC, created_at DESC`,
    [userId, start, next],
  );
  return result.rows;
}

/** Parcelados que só começam depois do mês atual, do mais próximo ao último. */
async function listUpcomingByUser(userId) {
  const { next } = monthBounds(monthOf(toLocalISODate()));
  const result = await database.query(
    `SELECT ${FIELDS} FROM expenses
      WHERE user_id = $1 AND deleted_at IS NULL
        AND recurrence = 'parcelado' AND spent_on >= $2
      ORDER BY expenses.spent_on, amount_cents DESC, created_at DESC`,
    [userId, next],
  );
  return result.rows;
}

/** Todos os gastos ativos, do mais recente ao mais antigo. */
async function listActiveByUser(userId) {
  const result = await database.query(
    `SELECT ${FIELDS}, import_key FROM expenses
      WHERE user_id = $1 AND deleted_at IS NULL
      ORDER BY created_at DESC, id`,
    [userId],
  );
  return result.rows;
}

async function findById(userId, id) {
  const result = await database.query(
    `SELECT ${FIELDS} FROM expenses
      WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
    [id, userId],
  );
  if (result.rowCount === 0) throw new NotFoundError("Gasto não encontrado.");
  return result.rows[0];
}

/**
 * Todos os gastos, inclusive os excluídos, com os valores que cada um já teve:
 * a base da evolução mensal. `ended_on` é o dia da exclusão (ou null).
 */
async function listHistoryByUser(userId) {
  const result = await database.query(
    `SELECT e.id,
            e.recurrence,
            e.installments,
            e.amount_cents,
            to_char(e.spent_on, 'YYYY-MM-DD') AS spent_on,
            to_char(e.billed_on, 'YYYY-MM-DD') AS billed_on,
            to_char(e.card_due_on, 'YYYY-MM-DD') AS card_due_on,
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

/** Tudo o que há sobre os gastos do usuário, para ele baixar. */
async function listForExport(userId) {
  const [history, details] = await Promise.all([
    listHistoryByUser(userId),
    database.query(
      `SELECT id, description, category, kind FROM expenses WHERE user_id = $1`,
      [userId],
    ),
  ]);
  const detailsById = new Map(details.rows.map((row) => [row.id, row]));
  return history
    .filter((item) => detailsById.has(item.id))
    .map((item) => ({ ...item, ...detailsById.get(item.id) }))
    .sort((a, b) => b.spent_on.localeCompare(a.spent_on));
}

async function create(userId, input) {
  const data = validate(input);
  // Uma única instrução: o gasto e o primeiro valor do histórico entram juntos.
  const result = await database.query(
    `WITH created AS (
       INSERT INTO expenses (user_id, description, amount_cents, category, kind, spent_on, recurrence, installments, card_due_on)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING ${FIELDS}
     ), history AS (
       INSERT INTO expense_amounts (expense_id, amount_cents, effective_on)
       SELECT id, amount_cents, $6 FROM created WHERE recurrence <> 'avulso'
     )
     SELECT * FROM created`,
    [
      userId,
      data.description,
      data.amount_cents,
      data.category,
      data.kind,
      data.spent_on,
      data.recurrence,
      data.installments,
      data.card_due_on ?? null,
    ],
  );
  return result.rows[0];
}

/**
 * Cria vários gastos de uma fatura, todos ou nenhum. `card_due_on` e
 * `import_key` vêm do importador. Os que já foram importados são ignorados.
 * Devolve quantos foram criados.
 */
async function createMany(userId, inputs) {
  const rows = inputs.map((input) => ({
    // O vencimento já foi conferido com a fatura inteira.
    ...validate({ ...input, card_due_on: undefined }),
    card_due_on: input.card_due_on ?? null,
    import_key: input.import_key,
  }));
  const result = await database.query(
    `WITH created AS (
       INSERT INTO expenses (user_id, description, amount_cents, category, kind, spent_on, recurrence, installments, card_due_on, import_key)
       SELECT $1, description, amount_cents, category, kind, spent_on, recurrence, installments, card_due_on, import_key
         FROM jsonb_to_recordset($2::jsonb) AS item(
              description text, amount_cents bigint, category text, kind text,
              spent_on date, recurrence text, installments smallint,
              card_due_on date, import_key text)
       ON CONFLICT (user_id, import_key)
         WHERE import_key IS NOT NULL AND deleted_at IS NULL
         DO NOTHING
       RETURNING id, amount_cents, spent_on, recurrence
     ), history AS (
       INSERT INTO expense_amounts (expense_id, amount_cents, effective_on)
       SELECT id, amount_cents, spent_on FROM created WHERE recurrence <> 'avulso'
     )
     SELECT count(*) AS total FROM created`,
    [userId, JSON.stringify(rows)],
  );
  return result.rows[0].total;
}

async function update(userId, id, input) {
  const today = toLocalISODate();
  const current = await findById(userId, id);
  const data = validate(input, { current, today });
  const entries = Object.entries(data);
  if (entries.length === 0) {
    throw new ValidationError("Nenhum campo para atualizar foi enviado.");
  }

  // Se o valor de um fixo ou parcelado mudou, registra o novo valor a partir de hoje:
  // os meses anteriores continuam com o valor antigo na evolução mensal.
  // Se a 1ª parcela ainda não chegou, não há o que preservar: recomeça.
  // Avulsos não têm histórico: o valor é sempre o do dia do gasto.
  const notStarted = current.spent_on > today;
  const sets = entries.map(([column], i) => `${column} = $${i + 5}`);
  const result = await database.query(
    `WITH updated AS (
       UPDATE expenses SET ${sets.join(", ")}, updated_at = now()
        WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
        RETURNING ${FIELDS}
     ), cleared AS (
       DELETE FROM expense_amounts a USING updated u
        WHERE a.expense_id = u.id AND $4::boolean
     ), history AS (
       INSERT INTO expense_amounts (expense_id, amount_cents, effective_on)
       SELECT u.id, u.amount_cents,
              CASE WHEN $4::boolean THEN u.spent_on::date
                   ELSE GREATEST($3::date, u.spent_on::date) END
         FROM updated u
        WHERE u.recurrence <> 'avulso'
          AND ($4::boolean OR u.amount_cents IS DISTINCT FROM (
          SELECT a.amount_cents FROM expense_amounts a
           WHERE a.expense_id = u.id
           ORDER BY a.effective_on DESC, a.created_at DESC
           LIMIT 1))
     )
     SELECT * FROM updated`,
    [id, userId, today, notStarted, ...entries.map(([, value]) => value)],
  );
  if (result.rowCount === 0) throw new NotFoundError("Gasto não encontrado.");
  return result.rows[0];
}

/**
 * Fixo ou parcelado: sai da lista, mas continua no histórico até hoje.
 * Avulso: é apagado de vez (excluir um avulso quase sempre é "lancei errado").
 */
async function remove(userId, id) {
  const deleted = await database.query(
    `DELETE FROM expenses
      WHERE id = $1 AND user_id = $2 AND recurrence = 'avulso'`,
    [id, userId],
  );
  if (deleted.rowCount > 0) return;

  const result = await database.query(
    `UPDATE expenses SET deleted_at = now(), updated_at = now()
      WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
    [id, userId],
  );
  if (result.rowCount === 0) throw new NotFoundError("Gasto não encontrado.");
}

export function assertUuid(id) {
  if (!isUuid(id)) throw new NotFoundError("Gasto não encontrado.");
}

const expense = {
  listByUser,
  listUpcomingByUser,
  listActiveByUser,
  listHistoryByUser,
  listForExport,
  create,
  createMany,
  update,
  remove,
};

export default expense;

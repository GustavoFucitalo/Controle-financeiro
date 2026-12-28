import database from "@/infra/database.js";
import { isValidMonth } from "./dates.js";
import { NotFoundError, ValidationError } from "./errors.js";
import { parseToCents } from "./money.js";

/** Renda temporária: soma à renda fixa do primeiro ao último mês informado. */

const FIELDS = `id, description, amount_cents,
  to_char(start_month, 'YYYY-MM') AS start_month,
  to_char(end_month, 'YYYY-MM') AS end_month`;

function validate(input) {
  const description = String(input.description ?? "")
    .replace(/\p{Cc}+/gu, " ")
    .trim();
  if (description.length < 1 || description.length > 120) {
    throw new ValidationError(
      "A descrição precisa ter entre 1 e 120 caracteres.",
    );
  }
  const amount_cents = parseToCents(input.amount, { field: "valor da renda" });

  const { start_month, end_month } = input;
  if (!isValidMonth(start_month) || !isValidMonth(end_month)) {
    throw new ValidationError(
      "Informe o primeiro e o último mês da renda.",
      "Use o formato AAAA-MM, como 2027-01.",
    );
  }
  if (end_month < start_month) {
    throw new ValidationError(
      "O último mês não pode ser antes do primeiro.",
      "Confira os dois meses e tente novamente.",
    );
  }
  return { description, amount_cents, start_month, end_month };
}

async function listByUser(userId) {
  const result = await database.query(
    `SELECT ${FIELDS} FROM extra_incomes
      WHERE user_id = $1
      ORDER BY extra_incomes.start_month, created_at`,
    [userId],
  );
  return result.rows;
}

async function create(userId, input) {
  const data = validate(input);
  const result = await database.query(
    `INSERT INTO extra_incomes (user_id, description, amount_cents, start_month, end_month)
     VALUES ($1, $2, $3, $4, $5) RETURNING ${FIELDS}`,
    [
      userId,
      data.description,
      data.amount_cents,
      `${data.start_month}-01`,
      `${data.end_month}-01`,
    ],
  );
  return result.rows[0];
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function remove(userId, id) {
  const result = UUID_RE.test(String(id))
    ? await database.query(
        "DELETE FROM extra_incomes WHERE id = $1 AND user_id = $2",
        [id, userId],
      )
    : { rowCount: 0 };
  if (result.rowCount === 0) throw new NotFoundError("Renda não encontrada.");
}

const extraIncome = { listByUser, create, remove };

export default extraIncome;

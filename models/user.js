import database from "@/infra/database.js";
import { ConflictError, ValidationError } from "./errors.js";
import { hashPassword } from "./password.js";

const PUBLIC_FIELDS =
  "id, name, email, monthly_income_cents, budget_needs_percent, budget_wants_percent, budget_savings_percent, created_at, updated_at";

/** Regras de tamanho da senha (o bcrypt ignora o que passa de 72 bytes). */
function validatePassword(input) {
  const rawPassword = String(input ?? "");
  if (rawPassword.length < 8) {
    throw new ValidationError(
      "A senha está curta demais.",
      `Use pelo menos 8 caracteres (você digitou ${rawPassword.length}).`,
    );
  }
  if (Buffer.byteLength(rawPassword) > 72) {
    throw new ValidationError(
      "A senha está longa demais.",
      "Use no máximo 72 caracteres. Acentos e emojis contam como mais de um.",
    );
  }
}

/** Confere nome e e-mail e devolve os dois limpos. */
function validateProfile({ name, email }) {
  const cleanName = String(name ?? "").trim();
  const cleanEmail = String(email ?? "")
    .trim()
    .toLowerCase();

  if (cleanName.length < 2) {
    throw new ValidationError(
      "Informe seu nome.",
      "Ele precisa ter pelo menos 2 letras.",
    );
  }
  if (cleanName.length > 80) {
    throw new ValidationError(
      "O nome está longo demais.",
      `Use no máximo 80 caracteres (você digitou ${cleanName.length}).`,
    );
  }
  if (!cleanEmail) {
    throw new ValidationError(
      "Informe seu e-mail.",
      "Ele será usado para entrar na sua conta.",
    );
  }
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
    cleanEmail.length > 254
  ) {
    throw new ValidationError(
      "O e-mail informado não é válido.",
      "Confira se ele está no formato nome@exemplo.com, sem espaços.",
    );
  }
  return { name: cleanName, email: cleanEmail };
}

function validateInput(input) {
  const profile = validateProfile(input);
  validatePassword(input.password);
  return { ...profile, password: String(input.password) };
}

async function create(input) {
  const { name, email, password } = validateInput(input);

  const existing = await database.query(
    "SELECT 1 FROM users WHERE email = $1",
    [email],
  );
  if (existing.rowCount > 0) {
    throw new ConflictError(
      "Este e-mail já está cadastrado.",
      "Se a conta é sua, use a opção Entrar. Se não, cadastre outro e-mail.",
    );
  }

  const passwordHash = await hashPassword(password);
  const result = await database.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${PUBLIC_FIELDS}`,
    [name, email, passwordHash],
  );
  return result.rows[0];
}

async function findByEmailWithPassword(email) {
  const result = await database.query(
    `SELECT ${PUBLIC_FIELDS}, password_hash FROM users WHERE email = $1`,
    [
      String(email ?? "")
        .trim()
        .toLowerCase(),
    ],
  );
  return result.rows[0] ?? null;
}

/** `profile` já validado por validateProfile. */
async function updateProfile(userId, { name, email }) {
  try {
    const result = await database.query(
      `UPDATE users SET name = $2, email = $3, updated_at = now() WHERE id = $1 RETURNING ${PUBLIC_FIELDS}`,
      [userId, name, email],
    );
    return result.rows[0];
  } catch (error) {
    // O banco não aceita dois usuários com o mesmo e-mail.
    if (error.code !== "23505") throw error;
    throw new ConflictError(
      "Este e-mail já está em uso.",
      "Seus dados não foram alterados. Escolha outro e-mail.",
    );
  }
}

async function updateIncome(userId, incomeCents) {
  const result = await database.query(
    `UPDATE users SET monthly_income_cents = $2, updated_at = now() WHERE id = $1 RETURNING ${PUBLIC_FIELDS}`,
    [userId, incomeCents],
  );
  return result.rows[0];
}

/** `budget` já validado por validateBudget (models/budget.js). */
async function updateBudget(userId, budget) {
  const result = await database.query(
    `UPDATE users
       SET budget_needs_percent = $2, budget_wants_percent = $3, budget_savings_percent = $4, updated_at = now()
     WHERE id = $1 RETURNING ${PUBLIC_FIELDS}`,
    [userId, budget.necessidade, budget.desejo, budget.poupanca],
  );
  return result.rows[0];
}

/** Grava a senha e encerra todas as sessões, em uma única instrução. */
async function updatePassword(userId, password) {
  const passwordHash = await hashPassword(String(password));
  await database.query(
    `WITH closed AS (DELETE FROM sessions WHERE user_id = $1)
     UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1`,
    [userId, passwordHash],
  );
}

/** Gastos, histórico e sessões vão junto (ON DELETE CASCADE). */
async function remove(userId) {
  await database.query("DELETE FROM users WHERE id = $1", [userId]);
}

const user = {
  create,
  findByEmailWithPassword,
  validateProfile,
  updateProfile,
  updateIncome,
  updateBudget,
  validatePassword,
  updatePassword,
  remove,
  PUBLIC_FIELDS,
};

export default user;

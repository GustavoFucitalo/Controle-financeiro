import database from "@/infra/database.js";
import { ConflictError, ValidationError } from "./errors.js";
import { hashPassword } from "./password.js";

const PUBLIC_FIELDS =
  "id, name, email, monthly_income_cents, created_at, updated_at";

function validateInput({ name, email, password }) {
  const cleanName = String(name ?? "").trim();
  const cleanEmail = String(email ?? "")
    .trim()
    .toLowerCase();
  const rawPassword = String(password ?? "");

  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new ValidationError("O nome precisa ter entre 2 e 80 caracteres.");
  }
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
    cleanEmail.length > 254
  ) {
    throw new ValidationError("Informe um e-mail válido.");
  }
  if (rawPassword.length < 8 || rawPassword.length > 72) {
    throw new ValidationError("A senha precisa ter entre 8 e 72 caracteres.");
  }

  return { name: cleanName, email: cleanEmail, password: rawPassword };
}

async function create(input) {
  const { name, email, password } = validateInput(input);

  const existing = await database.query(
    "SELECT 1 FROM users WHERE email = $1",
    [email],
  );
  if (existing.rowCount > 0) {
    throw new ConflictError("Este e-mail já está cadastrado.");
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

async function updateIncome(userId, incomeCents) {
  const result = await database.query(
    `UPDATE users SET monthly_income_cents = $2, updated_at = now() WHERE id = $1 RETURNING ${PUBLIC_FIELDS}`,
    [userId, incomeCents],
  );
  return result.rows[0];
}

const user = { create, findByEmailWithPassword, updateIncome, PUBLIC_FIELDS };

export default user;

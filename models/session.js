import crypto from "node:crypto";
import database from "@/infra/database.js";

export const SESSION_COOKIE = "cf_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 dias

/** O banco guarda só o hash: uma cópia dele não dá acesso às contas. */
const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

async function create(userId) {
  const token = crypto.randomBytes(48).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  // Aproveita para apagar as vencidas: não servem para mais nada.
  await database.query(
    "DELETE FROM sessions WHERE user_id = $1 AND expires_at <= now()",
    [userId],
  );
  await database.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [hashToken(token), userId, expiresAt],
  );
  return { token, expiresAt };
}

async function findUserByToken(token) {
  if (!token) return null;

  const result = await database.query(
    `SELECT u.id, u.name, u.email, u.monthly_income_cents,
            u.budget_needs_percent, u.budget_wants_percent, u.budget_savings_percent,
            u.created_at, u.updated_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return result.rows[0] ?? null;
}

async function remove(token) {
  if (!token) return;
  await database.query("DELETE FROM sessions WHERE token_hash = $1", [
    hashToken(token),
  ]);
}

export function cookieOptions(expiresAt) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

const session = { create, findUserByToken, remove };

export default session;

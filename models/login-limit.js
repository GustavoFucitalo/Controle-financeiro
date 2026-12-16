import crypto from "node:crypto";
import database from "@/infra/database.js";
import { TooManyRequestsError } from "./errors.js";

const WINDOW_MINUTES = 15;

/**
 * Tentativas aceitas em 15 minutos. O limite menor é por e-mail + IP, para que
 * um estranho errando a senha não bloqueie o dono da conta em outra rede. Os
 * outros dois seguram quem troca de e-mail ou de IP.
 */
export const LOGIN_LIMITS = { pair: 10, email: 100, ip: 100 };

const hash = (text) => crypto.createHash("sha256").update(text).digest("hex");

/**
 * Registra uma tentativa de login e recusa se passou do limite. É registrada
 * antes de conferir a senha, para tentativas simultâneas não escaparem.
 */
async function register({ email, ip }) {
  const keys = {
    pair: hash(`pair|${email}|${ip}`),
    email: hash(`email|${email}`),
    ip: hash(`ip|${ip}`),
  };
  await database.query(
    `DELETE FROM login_attempts
      WHERE created_at < now() - make_interval(mins => $1)`,
    [WINDOW_MINUTES],
  );
  const inserted = await database.query(
    `INSERT INTO login_attempts (key) SELECT unnest($1::text[]) RETURNING id`,
    [Object.values(keys)],
  );
  const attempt = { keys, ids: inserted.rows.map((row) => row.id) };

  const counts = await database.query(
    `SELECT key, count(*) AS total FROM login_attempts
      WHERE key = ANY($1) AND created_at >= now() - make_interval(mins => $2)
      GROUP BY key`,
    [Object.values(keys), WINDOW_MINUTES],
  );
  const totals = new Map(counts.rows.map((row) => [row.key, row.total]));
  const exceeded = Object.entries(LOGIN_LIMITS).some(
    ([name, limit]) => totals.get(keys[name]) > limit,
  );
  if (exceeded) {
    // A recusada não conta: insistir não aumenta o tempo de espera.
    await forget(attempt.ids);
    throw new TooManyRequestsError(
      "Muitas tentativas de entrar em pouco tempo.",
      `Aguarde até ${WINDOW_MINUTES} minutos e tente de novo.`,
    );
  }
  return attempt;
}

/** Senha certa: a tentativa deixa de contar e o limite da pessoa é zerado. */
async function clear({ keys, ids }) {
  await forget(ids);
  await database.query("DELETE FROM login_attempts WHERE key = $1", [
    keys.pair,
  ]);
}

async function forget(ids) {
  await database.query("DELETE FROM login_attempts WHERE id = ANY($1)", [ids]);
}

const loginLimit = { register, clear };

export default loginLimit;

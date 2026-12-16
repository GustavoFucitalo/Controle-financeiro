import crypto from "node:crypto";
import database from "@/infra/database.js";
import { TooManyRequestsError } from "./errors.js";

const WINDOW_MINUTES = 15;

/**
 * Tentativas de conferir uma senha (login e apagar a conta) em 15 minutos. O
 * limite menor é por e-mail + IP, para que um estranho errando a senha não
 * bloqueie o dono da conta em outra rede. Os outros dois seguram quem troca de
 * e-mail ou de IP.
 */
export const PASSWORD_LIMITS = { pair: 10, email: 100, ip: 100 };

/**
 * Tentativas de cadastro ou troca de e-mail por IP em 15 minutos. As duas avisam
 * quando o e-mail já tem conta, e o limite impede testar uma lista deles.
 */
export const SIGNUP_LIMIT = 10;

const hash = (text) => crypto.createHash("sha256").update(text).digest("hex");

/**
 * Registra uma tentativa e recusa se algum limite foi passado. É registrada
 * antes da conferência, para tentativas simultâneas não escaparem.
 * `limits`: [{ name, limit }]; só o hash de `name` é guardado.
 */
async function register(limits, message) {
  const limitByKey = new Map(limits.map((l) => [hash(l.name), l.limit]));
  const keys = [...limitByKey.keys()];

  await database.query(
    `DELETE FROM login_attempts
      WHERE created_at < now() - make_interval(mins => $1)`,
    [WINDOW_MINUTES],
  );
  const inserted = await database.query(
    `INSERT INTO login_attempts (key) SELECT unnest($1::text[]) RETURNING id`,
    [keys],
  );
  const ids = inserted.rows.map((row) => row.id);

  const counts = await database.query(
    `SELECT key, count(*) AS total FROM login_attempts
      WHERE key = ANY($1) AND created_at >= now() - make_interval(mins => $2)
      GROUP BY key`,
    [keys, WINDOW_MINUTES],
  );
  if (counts.rows.some((row) => row.total > limitByKey.get(row.key))) {
    // A recusada não conta: insistir não aumenta o tempo de espera.
    await forget(ids);
    throw new TooManyRequestsError(
      message,
      `Aguarde até ${WINDOW_MINUTES} minutos e tente de novo.`,
    );
  }
  return ids;
}

async function forget(ids) {
  await database.query("DELETE FROM login_attempts WHERE id = ANY($1)", [ids]);
}

const pairName = ({ email, ip }) => `pair|${email}|${ip}`;

async function registerPassword({ email, ip }) {
  const ids = await register(
    [
      { name: pairName({ email, ip }), limit: PASSWORD_LIMITS.pair },
      { name: `email|${email}`, limit: PASSWORD_LIMITS.email },
      { name: `ip|${ip}`, limit: PASSWORD_LIMITS.ip },
    ],
    "Muitas tentativas com a senha em pouco tempo.",
  );
  return { email, ip, ids };
}

/** Senha certa: a tentativa deixa de contar e o limite da pessoa é zerado. */
async function clearPassword({ email, ip, ids }) {
  await forget(ids);
  await database.query("DELETE FROM login_attempts WHERE key = $1", [
    hash(pairName({ email, ip })),
  ]);
}

async function registerSignup({ ip }) {
  await register(
    [{ name: `signup|${ip}`, limit: SIGNUP_LIMIT }],
    "Muitas tentativas com e-mails em pouco tempo.",
  );
}

const attemptLimit = { registerPassword, clearPassword, registerSignup };

export default attemptLimit;

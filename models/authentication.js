import { cookies } from "next/headers";
import { UnauthorizedError } from "./errors.js";
import { comparePassword } from "./password.js";
import session, { SESSION_COOKIE } from "./session.js";
import user from "./user.js";

/** Usuário logado (ou null), lido a partir do cookie de sessão. */
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return session.findUserByToken(token);
}

export async function requireUser() {
  const current = await getCurrentUser();
  if (!current) throw new UnauthorizedError();
  return current;
}

export async function verifyCredentials(email, password) {
  const found = await user.findByEmailWithPassword(email);
  // Compara mesmo quando o usuário não existe, para não revelar e-mails cadastrados pelo tempo de resposta.
  const hash =
    found?.password_hash ??
    "$2b$04$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali";
  const valid = await comparePassword(String(password ?? ""), hash);

  if (!found || !valid) {
    throw new UnauthorizedError(
      "E-mail ou senha incorretos.",
      "Confira se digitou o e-mail certo e se o Caps Lock está desligado.",
    );
  }

  const { password_hash: _ignored, ...publicUser } = found;
  return publicUser;
}

import { cookies } from "next/headers";
import { UnauthorizedError } from "./errors.js";
import loginLimit from "./login-limit.js";
import { comparePassword, DUMMY_HASH } from "./password.js";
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

/** `ip`: de onde vem a tentativa, para limitar quem tenta adivinhar senhas. */
export async function verifyCredentials(email, password, { ip }) {
  const attempt = await loginLimit.register({
    email: String(email ?? "")
      .trim()
      .toLowerCase(),
    ip,
  });

  const found = await user.findByEmailWithPassword(email);
  // Compara mesmo quando o usuário não existe, para não revelar e-mails cadastrados pelo tempo de resposta.
  const hash = found?.password_hash ?? DUMMY_HASH;
  const valid = await comparePassword(String(password ?? ""), hash);

  if (!found || !valid) {
    throw new UnauthorizedError(
      "E-mail ou senha incorretos.",
      "Confira se digitou o e-mail certo e se o Caps Lock está desligado.",
    );
  }

  await loginLimit.clear(attempt);
  const { password_hash: _ignored, ...publicUser } = found;
  return publicUser;
}

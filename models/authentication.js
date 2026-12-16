import { cookies } from "next/headers";
import attemptLimit from "./attempt-limit.js";
import { UnauthorizedError } from "./errors.js";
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
  const attempt = await attemptLimit.registerPassword({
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

  await attemptLimit.clearPassword(attempt);
  const { password_hash: _ignored, ...publicUser } = found;
  return publicUser;
}

/**
 * Apaga a conta e todos os dados dela. Pede a senha de novo: uma sessão aberta
 * em outro aparelho não basta.
 */
export async function deleteAccount(current, password, { ip }) {
  try {
    await verifyCredentials(current.email, password, { ip });
  } catch (error) {
    if (!(error instanceof UnauthorizedError)) throw error;
    throw new UnauthorizedError(
      "Senha incorreta.",
      "Sua conta não foi apagada. Confira a senha e tente de novo.",
    );
  }
  await user.remove(current.id);
}

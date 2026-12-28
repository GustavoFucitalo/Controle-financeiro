import { cookies } from "next/headers";
import attemptLimit from "./attempt-limit.js";
import {
  SessionExpiredError,
  UnauthorizedError,
  ValidationError,
} from "./errors.js";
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
  if (!current) throw new SessionExpiredError();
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
 * Pede a senha de novo antes de uma ação delicada: uma sessão esquecida aberta
 * não basta para ela.
 */
async function confirmPassword(current, password, { ip, action }) {
  try {
    await verifyCredentials(current.email, password, { ip });
  } catch (error) {
    if (!(error instanceof UnauthorizedError)) throw error;
    throw new UnauthorizedError("Senha incorreta.", action);
  }
}

/**
 * Altera nome e e-mail. O e-mail é o que dá acesso à conta, então trocá-lo
 * exige a senha e conta no limite de cadastro: a resposta também revela se um
 * endereço já tem conta.
 */
export async function updateProfile(
  current,
  { name = current.name, email = current.email, password },
  { ip },
) {
  const profile = user.validateProfile({ name, email });
  if (profile.email !== current.email) {
    await confirmPassword(current, password, {
      ip,
      action: "Seus dados não foram alterados. Confira a senha.",
    });
    await attemptLimit.registerSignup({ ip });
  }
  return user.updateProfile(current.id, profile);
}

/** Apaga a conta e todos os dados dela. */
export async function deleteAccount(current, password, { ip }) {
  await confirmPassword(current, password, {
    ip,
    action: "Sua conta não foi apagada. Confira a senha e tente de novo.",
  });
  await user.remove(current.id);
}

/**
 * Troca a senha e encerra todas as sessões, para desconectar quem tenha entrado
 * com a antiga. Devolve uma sessão nova para quem fez a troca.
 */
export async function changePassword(
  current,
  { current_password, new_password },
  { ip },
) {
  // Valida antes: um erro na senha nova não gasta uma tentativa.
  user.validatePassword(new_password);
  await confirmPassword(current, current_password, {
    ip,
    action: "Confira a senha atual e tente de novo.",
  });
  if (new_password === current_password) {
    throw new ValidationError(
      "A senha nova é igual à atual.",
      "Escolha uma senha diferente.",
    );
  }
  await user.updatePassword(current.id, new_password);
  return session.create(current.id);
}

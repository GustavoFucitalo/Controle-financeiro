import bcrypt from "bcryptjs";

const ROUNDS = process.env.NODE_ENV === "production" ? 12 : 4;

export async function hashPassword(password) {
  return bcrypt.hash(password, ROUNDS);
}

/**
 * Hash de nenhuma senha, com o mesmo custo dos reais. Comparar com ele quando o
 * e-mail não existe faz o login demorar o mesmo tempo nos dois casos.
 */
export const DUMMY_HASH = `$2b$${String(ROUNDS).padStart(2, "0")}$${".".repeat(53)}`;

export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

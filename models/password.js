import bcrypt from "bcryptjs";

const ROUNDS = process.env.NODE_ENV === "production" ? 12 : 4;

export async function hashPassword(password) {
  return bcrypt.hash(password, ROUNDS);
}

export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

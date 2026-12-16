import { afterAll, beforeEach, describe, expect, it } from "vitest";
import database from "@/infra/database.js";
import { verifyCredentials } from "./authentication.js";
import { LOGIN_LIMITS } from "./login-limit.js";
import session from "./session.js";
import user from "./user.js";

const PASSWORD = "senha-correta-123";
const IP = "203.0.113.7";

let account;
let count = 0;

beforeEach(async () => {
  await database.query("DELETE FROM login_attempts");
  count += 1;
  account = await user.create({
    name: "Teste",
    email: `login${count}@example.com`,
    password: PASSWORD,
  });
});

afterAll(() => database.getPool().end());

const login = (password = PASSWORD, { email = account.email, ip = IP } = {}) =>
  verifyCredentials(email, password, { ip });

/** Erra a senha `times` vezes e devolve o nome de cada erro. */
async function fail(times, options) {
  const names = [];
  for (let i = 0; i < times; i++) {
    names.push(await login("senha-errada", options).catch((e) => e.name));
  }
  return names;
}

describe("limite de tentativas de login", () => {
  it("bloqueia depois do limite, mesmo com a senha certa", async () => {
    const names = await fail(LOGIN_LIMITS.pair);
    expect(new Set(names)).toEqual(new Set(["UnauthorizedError"]));
    await expect(login()).rejects.toMatchObject({
      name: "TooManyRequestsError",
      statusCode: 429,
    });
  });

  it("não é contornado mudando maiúsculas e espaços do e-mail", async () => {
    await fail(LOGIN_LIMITS.pair);
    const email = ` ${account.email.toUpperCase()} `;
    expect(await fail(1, { email })).toEqual(["TooManyRequestsError"]);
  });

  it("não bloqueia o dono da conta em outra rede", async () => {
    await fail(LOGIN_LIMITS.pair + 1);
    expect(await login(PASSWORD, { ip: "198.51.100.1" })).toMatchObject({
      id: account.id,
    });
  });

  it("segura tentativas simultâneas", async () => {
    const results = await Promise.all(
      Array.from({ length: LOGIN_LIMITS.pair * 3 }, () =>
        login("senha-errada").catch((e) => e.name),
      ),
    );
    const checked = results.filter((name) => name === "UnauthorizedError");
    expect(checked.length).toBeLessThanOrEqual(LOGIN_LIMITS.pair);
  });

  it.each([
    ["trocando de e-mail", "ip", (i) => ({ email: `vitima${i}@example.com` })],
    ["trocando de IP", "email", (i) => ({ ip: `198.51.100.${i}` })],
  ])("segura quem tenta %s", async (_, limit, optionsFor) => {
    for (let i = 0; i < LOGIN_LIMITS[limit]; i++) await fail(1, optionsFor(i));
    expect(await fail(1, optionsFor(200))).toEqual(["TooManyRequestsError"]);
  });

  it("zera ao acertar a senha", async () => {
    await fail(LOGIN_LIMITS.pair - 1);
    await login();
    expect(await fail(1)).toEqual(["UnauthorizedError"]);
  });

  it("libera depois de 15 minutos e apaga os registros antigos", async () => {
    await fail(LOGIN_LIMITS.pair);
    await database.query(
      "UPDATE login_attempts SET created_at = now() - interval '16 minutes'",
    );
    expect(await login()).toMatchObject({ id: account.id });
    const left = await database.query("SELECT 1 FROM login_attempts");
    expect(left.rowCount).toBe(0);
  });

  it("não guarda o e-mail nem o IP", async () => {
    await fail(1);
    const { rows } = await database.query("SELECT * FROM login_attempts");
    expect(rows).toHaveLength(3);
    const saved = JSON.stringify(rows);
    expect(saved).not.toContain(account.email);
    expect(saved).not.toContain(IP);
  });
});

describe("login", () => {
  it("dá a mesma resposta para senha errada e e-mail sem conta", async () => {
    const wrong = await login("senha-errada").catch((e) => e.toJSON());
    const unknown = await login("senha-errada", {
      email: "ninguem@example.com",
    }).catch((e) => e.toJSON());
    expect(unknown).toEqual(wrong);
  });

  it("não devolve o hash da senha", async () => {
    expect(await login()).not.toHaveProperty("password_hash");
  });
});

describe("sessão", () => {
  it("guarda no banco só o hash do token", async () => {
    const { token } = await session.create(account.id);
    const { rows } = await database.query(
      "SELECT * FROM sessions WHERE user_id = $1",
      [account.id],
    );
    expect(JSON.stringify(rows)).not.toContain(token);
    expect(await session.findUserByToken(token)).toMatchObject({
      id: account.id,
    });
    // O que está no banco não serve para entrar.
    expect(await session.findUserByToken(rows[0].token_hash)).toBeNull();
  });

  it("deixa de valer ao sair e depois de vencer", async () => {
    const first = await session.create(account.id);
    await session.remove(first.token);
    expect(await session.findUserByToken(first.token)).toBeNull();

    const second = await session.create(account.id);
    await database.query(
      "UPDATE sessions SET expires_at = now() - interval '1 second'",
    );
    expect(await session.findUserByToken(second.token)).toBeNull();
  });
});

describe("erros do banco", () => {
  it("não levam os dados da linha", async () => {
    const error = await database
      .query(
        "INSERT INTO users (name, email, password_hash) VALUES ('Segredo', $1, 'x')",
        [account.email],
      )
      .catch((e) => e);
    expect(error.code).toBe("23505");
    expect(error.detail).toBeUndefined();
    expect(error.where).toBeUndefined();
  });
});

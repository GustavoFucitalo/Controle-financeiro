import { afterAll, beforeEach, describe, expect, it } from "vitest";
import database from "@/infra/database.js";
import attemptLimit, {
  PASSWORD_LIMITS,
  SIGNUP_LIMIT,
} from "./attempt-limit.js";
import {
  changePassword,
  deleteAccount,
  updateProfile,
  verifyCredentials,
} from "./authentication.js";
import expense from "./expense.js";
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
    const names = await fail(PASSWORD_LIMITS.pair);
    expect(new Set(names)).toEqual(new Set(["UnauthorizedError"]));
    await expect(login()).rejects.toMatchObject({
      name: "TooManyRequestsError",
      statusCode: 429,
    });
  });

  it("não é contornado mudando maiúsculas e espaços do e-mail", async () => {
    await fail(PASSWORD_LIMITS.pair);
    const email = ` ${account.email.toUpperCase()} `;
    expect(await fail(1, { email })).toEqual(["TooManyRequestsError"]);
  });

  it("não bloqueia o dono da conta em outra rede", async () => {
    await fail(PASSWORD_LIMITS.pair + 1);
    expect(await login(PASSWORD, { ip: "198.51.100.1" })).toMatchObject({
      id: account.id,
    });
  });

  it("segura tentativas simultâneas", async () => {
    const results = await Promise.all(
      Array.from({ length: PASSWORD_LIMITS.pair * 3 }, () =>
        login("senha-errada").catch((e) => e.name),
      ),
    );
    const checked = results.filter((name) => name === "UnauthorizedError");
    expect(checked.length).toBeLessThanOrEqual(PASSWORD_LIMITS.pair);
  });

  it.each([
    ["trocando de e-mail", "ip", (i) => ({ email: `vitima${i}@example.com` })],
    ["trocando de IP", "email", (i) => ({ ip: `198.51.100.${i}` })],
  ])("segura quem tenta %s", async (_, limit, optionsFor) => {
    for (let i = 0; i < PASSWORD_LIMITS[limit]; i++)
      await fail(1, optionsFor(i));
    expect(await fail(1, optionsFor(200))).toEqual(["TooManyRequestsError"]);
  });

  it("zera ao acertar a senha", async () => {
    await fail(PASSWORD_LIMITS.pair - 1);
    await login();
    expect(await fail(1)).toEqual(["UnauthorizedError"]);
  });

  it("libera depois de 15 minutos e apaga os registros antigos", async () => {
    await fail(PASSWORD_LIMITS.pair);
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

describe("limite de cadastro", () => {
  const signup = (ip = IP) =>
    attemptLimit.registerSignup({ ip }).then(
      () => "aceito",
      (e) => e.name,
    );

  it("bloqueia o IP depois do limite, sem afetar os outros", async () => {
    for (let i = 0; i < SIGNUP_LIMIT; i++)
      expect(await signup()).toBe("aceito");
    expect(await signup()).toBe("TooManyRequestsError");
    expect(await signup("198.51.100.1")).toBe("aceito");
  });

  it("não atrapalha o login", async () => {
    for (let i = 0; i <= SIGNUP_LIMIT; i++) await signup();
    expect(await login()).toMatchObject({ id: account.id });
  });
});

describe("deleteAccount", () => {
  const rowsOf = async (userId) => {
    const { rows } = await database.query(
      `SELECT (SELECT count(*) FROM users WHERE id = $1) AS users,
              (SELECT count(*) FROM sessions WHERE user_id = $1) AS sessions,
              (SELECT count(*) FROM expenses WHERE user_id = $1) AS expenses`,
      [userId],
    );
    return rows[0];
  };
  const countAmounts = async () =>
    (await database.query("SELECT count(*) AS total FROM expense_amounts"))
      .rows[0].total;

  /** Conta com uma sessão, um gasto ativo e um excluído (que fica no banco). */
  async function fill(userId) {
    const input = {
      amount: "10",
      category: "outros",
      recurrence: "mensal",
      spent_on: "2026-01-10",
    };
    await expense.create(userId, { ...input, description: "Ativo" });
    const { id } = await expense.create(userId, {
      ...input,
      description: "Excluído",
    });
    await expense.remove(userId, id);
    return session.create(userId);
  }

  it("apaga tudo da conta, e só dela", async () => {
    const other = await user.create({
      name: "Outra pessoa",
      email: `outra${count}@example.com`,
      password: PASSWORD,
    });
    await fill(other.id);
    const amountsBefore = await countAmounts();
    const { token } = await fill(account.id);

    await deleteAccount(account, PASSWORD, { ip: IP });

    expect(await rowsOf(account.id)).toEqual({
      users: 0,
      sessions: 0,
      expenses: 0,
    });
    expect(await countAmounts()).toBe(amountsBefore);
    expect(await session.findUserByToken(token)).toBeNull();
    expect(await rowsOf(other.id)).toEqual({
      users: 1,
      sessions: 1,
      expenses: 2,
    });
  });

  it.each([
    ["errada", "senha-errada"],
    ["vazia", ""],
    ["ausente", undefined],
  ])("não apaga nada com a senha %s", async (_, password) => {
    await fill(account.id);
    await expect(
      deleteAccount(account, password, { ip: IP }),
    ).rejects.toMatchObject({ statusCode: 401, message: "Senha incorreta." });
    expect(await rowsOf(account.id)).toEqual({
      users: 1,
      sessions: 1,
      expenses: 2,
    });
  });

  it("também limita as tentativas de adivinhar a senha", async () => {
    await fail(PASSWORD_LIMITS.pair);
    await expect(
      deleteAccount(account, PASSWORD, { ip: IP }),
    ).rejects.toMatchObject({ name: "TooManyRequestsError" });
    expect((await rowsOf(account.id)).users).toBe(1);
  });
});

describe("updateProfile", () => {
  const update = (input) => updateProfile(account, input, { ip: IP });
  const stored = () => user.findByEmailWithPassword(account.email);

  it("altera só o nome sem pedir a senha", async () => {
    expect(await update({ name: "  Nome Novo " })).toMatchObject({
      id: account.id,
      name: "Nome Novo",
      email: account.email,
    });
  });

  it("não pede a senha se o e-mail só mudou em maiúsculas ou espaços", async () => {
    const email = ` ${account.email.toUpperCase()} `;
    expect(await update({ email })).toMatchObject({ email: account.email });
  });

  it("troca o e-mail com a senha, e o login passa a ser por ele", async () => {
    const email = `novo${count}@example.com`;
    const updated = await update({
      email: ` ${email.toUpperCase()}`,
      password: PASSWORD,
    });
    expect(updated).toMatchObject({ name: "Teste", email });
    expect(updated).not.toHaveProperty("password_hash");
    expect(await login(PASSWORD, { email })).toMatchObject({ id: account.id });
    await expect(login()).rejects.toMatchObject({ statusCode: 401 });
  });

  it.each([
    ["sem senha", { password: undefined }, 401],
    ["com a senha errada", { password: "senha-errada" }, 401],
    ["com e-mail inválido", { email: "invalido" }, 400],
    ["com nome curto", { name: "A" }, 400],
  ])("não muda nada %s", async (_, input, statusCode) => {
    const change = {
      name: "Outro",
      email: `recusado${count}@example.com`,
      password: PASSWORD,
      ...input,
    };
    await expect(update(change)).rejects.toMatchObject({ statusCode });
    expect(await stored()).toMatchObject({ name: "Teste" });
  });

  it("recusa o e-mail de outra conta e não muda nada", async () => {
    const email = `ocupado${count}@example.com`;
    await user.create({ name: "Outra pessoa", email, password: PASSWORD });
    await expect(
      update({ name: "Outro", email, password: PASSWORD }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(await stored()).toMatchObject({ name: "Teste" });
  });

  it("limita a busca por e-mails cadastrados", async () => {
    for (let i = 0; i < SIGNUP_LIMIT; i++) {
      await attemptLimit.registerSignup({ ip: IP });
    }
    await expect(
      update({ email: `limite${count}@example.com`, password: PASSWORD }),
    ).rejects.toMatchObject({ statusCode: 429 });
    expect(await update({ name: "Só o nome" })).toMatchObject({
      name: "Só o nome",
    });
  });
});

describe("changePassword", () => {
  const NEW = "senha-nova-456";
  const change = (input = {}) =>
    changePassword(
      account,
      { current_password: PASSWORD, new_password: NEW, ...input },
      { ip: IP },
    );

  it("passa a valer só a senha nova", async () => {
    await change();
    expect(await login(NEW)).toMatchObject({ id: account.id });
    expect(await fail(1)).toEqual(["UnauthorizedError"]);
    await expect(login(PASSWORD)).rejects.toMatchObject({ statusCode: 401 });
  });

  it("encerra todas as sessões e cria uma nova, sem afetar outras contas", async () => {
    const other = await user.create({
      name: "Outra pessoa",
      email: `troca${count}@example.com`,
      password: PASSWORD,
    });
    const otherSession = await session.create(other.id);
    const old = [
      await session.create(account.id),
      await session.create(account.id),
    ];
    const fresh = await change();

    for (const { token } of old) {
      expect(await session.findUserByToken(token)).toBeNull();
    }
    expect(await session.findUserByToken(fresh.token)).toMatchObject({
      id: account.id,
    });
    expect(await session.findUserByToken(otherSession.token)).not.toBeNull();
  });

  it.each([
    ["senha atual errada", { current_password: "errada-123" }, "incorreta"],
    ["senha atual ausente", { current_password: undefined }, "incorreta"],
    ["senha nova curta", { new_password: "1234567" }, "curta demais"],
    ["senha nova longa", { new_password: "a".repeat(73) }, "longa demais"],
    ["senha nova ausente", { new_password: undefined }, "curta demais"],
    ["senha nova igual à atual", { new_password: PASSWORD }, "igual à atual"],
  ])("recusa %s e não muda nada", async (_, input, message) => {
    const { token } = await session.create(account.id);
    await expect(change(input)).rejects.toThrow(message);
    expect(await session.findUserByToken(token)).not.toBeNull();
    expect(await login()).toMatchObject({ id: account.id });
  });

  it("também limita as tentativas de adivinhar a senha", async () => {
    await fail(PASSWORD_LIMITS.pair);
    await expect(change()).rejects.toMatchObject({
      name: "TooManyRequestsError",
    });
  });
});

describe("sessão", () => {
  it("apaga as vencidas da pessoa ao entrar de novo", async () => {
    await session.create(account.id);
    await database.query(
      "UPDATE sessions SET expires_at = now() - interval '1 day' WHERE user_id = $1",
      [account.id],
    );
    await session.create(account.id);
    const { rowCount } = await database.query(
      "SELECT 1 FROM sessions WHERE user_id = $1",
      [account.id],
    );
    expect(rowCount).toBe(1);
  });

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

describe("tamanho da senha", () => {
  it("conta bytes: o bcrypt ignoraria o fim de uma senha com acentos", () => {
    expect(() => user.validatePassword("a".repeat(72))).not.toThrow();
    expect(() => user.validatePassword("á".repeat(40))).toThrow(
      "A senha está longa demais.",
    );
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

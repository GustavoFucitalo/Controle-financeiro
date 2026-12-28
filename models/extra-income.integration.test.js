import { afterAll, beforeEach, describe, expect, it } from "vitest";
import database from "@/infra/database.js";
import extraIncome from "./extra-income.js";

let userId;
let userCount = 0;

async function createUser() {
  userCount += 1;
  const result = await database.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ('Teste', $1, 'hash') RETURNING id`,
    [`renda${userCount}@example.com`],
  );
  return result.rows[0].id;
}

const benefit = (overrides = {}) => ({
  description: "Auxílio",
  amount: "2.200,00",
  start_month: "2027-01",
  end_month: "2027-04",
  ...overrides,
});

beforeEach(async () => {
  userId = await createUser();
});

afterAll(() => database.getPool().end());

describe("renda temporária", () => {
  it("salva e lista só as do próprio usuário", async () => {
    await extraIncome.create(await createUser(), benefit());
    await extraIncome.create(userId, benefit());
    expect(await extraIncome.listByUser(userId)).toEqual([
      {
        id: expect.any(String),
        description: "Auxílio",
        amount_cents: 2200_00,
        start_month: "2027-01",
        end_month: "2027-04",
      },
    ]);
  });

  it.each([
    ["descrição vazia", { description: " " }, "entre 1 e 120"],
    ["valor zero", { amount: "0" }, "maior que zero"],
    ["mês inválido", { start_month: "2027-13" }, "primeiro e o último mês"],
    ["fim antes do início", { end_month: "2026-12" }, "antes do primeiro"],
  ])("recusa %s", async (_, overrides, message) => {
    await expect(
      extraIncome.create(userId, benefit(overrides)),
    ).rejects.toMatchObject({
      name: "ValidationError",
      message: expect.stringContaining(message),
    });
    expect(await extraIncome.listByUser(userId)).toEqual([]);
  });

  it("edita a própria, mas não a de outro usuário", async () => {
    const { id } = await extraIncome.create(userId, benefit());
    const changes = benefit({ amount: "2.500,00", end_month: "2027-06" });
    const otherUserId = await createUser();
    for (const [owner, target] of [
      [otherUserId, id],
      [userId, "123"],
    ]) {
      await expect(
        extraIncome.update(owner, target, changes),
      ).rejects.toMatchObject({ name: "NotFoundError" });
    }
    await expect(
      extraIncome.update(userId, id, benefit({ end_month: "2026-12" })),
    ).rejects.toMatchObject({ name: "ValidationError" });
    expect((await extraIncome.listByUser(userId))[0].amount_cents).toBe(
      2200_00,
    );

    await extraIncome.update(userId, id, changes);
    expect(await extraIncome.listByUser(userId)).toEqual([
      {
        id,
        description: "Auxílio",
        amount_cents: 2500_00,
        start_month: "2027-01",
        end_month: "2027-06",
      },
    ]);
  });

  it("exclui a própria, mas não a de outro usuário", async () => {
    const { id } = await extraIncome.create(userId, benefit());
    const otherUserId = await createUser();
    for (const [owner, target] of [
      [otherUserId, id],
      [userId, "123"],
    ]) {
      await expect(extraIncome.remove(owner, target)).rejects.toMatchObject({
        name: "NotFoundError",
      });
    }
    await extraIncome.remove(userId, id);
    expect(await extraIncome.listByUser(userId)).toEqual([]);
  });

  it("é apagada junto com a conta", async () => {
    await extraIncome.create(userId, benefit());
    await database.query("DELETE FROM users WHERE id = $1", [userId]);
    expect(await extraIncome.listByUser(userId)).toEqual([]);
  });
});

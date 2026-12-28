import { afterAll, beforeEach, describe, expect, it } from "vitest";
import database from "@/infra/database.js";
import goal from "./goal.js";

let userId;
let userCount = 0;

async function createUser() {
  userCount += 1;
  const result = await database.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ('Teste', $1, 'hash') RETURNING id`,
    [`meta${userCount}@example.com`],
  );
  return result.rows[0].id;
}

const trip = (overrides = {}) => ({
  name: "Viagem em 2027",
  kind: "viagem",
  target: "5.000,00",
  saved: "2.000,00",
  ...overrides,
});

beforeEach(async () => {
  userId = await createUser();
});

afterAll(() => database.getPool().end());

describe("metas", () => {
  it("salva e lista só as do próprio usuário", async () => {
    await goal.create(await createUser(), trip());
    await goal.create(userId, trip());
    expect(await goal.listByUser(userId)).toEqual([
      {
        id: expect.any(String),
        name: "Viagem em 2027",
        kind: "viagem",
        target_cents: 5000_00,
        saved_cents: 2000_00,
      },
    ]);
  });

  it("aceita começar do zero", async () => {
    const created = await goal.create(userId, trip({ saved: "0" }));
    expect(created.saved_cents).toBe(0);
  });

  it.each([
    ["nome vazio", { name: " " }, "entre 1 e 80"],
    ["tipo desconhecido", { kind: "toString" }, "Tipo de meta"],
    ["meta zero", { target: "0" }, "maior que zero"],
    ["guardado negativo", { saved: "-1" }, "maior que zero"],
  ])("recusa %s", async (_, overrides, message) => {
    await expect(goal.create(userId, trip(overrides))).rejects.toMatchObject({
      name: "ValidationError",
      message: expect.stringContaining(message),
    });
    expect(await goal.listByUser(userId)).toEqual([]);
  });

  it("edita e exclui a própria, mas não a de outro usuário", async () => {
    const { id } = await goal.create(userId, trip());
    const otherUserId = await createUser();
    for (const [owner, target] of [
      [otherUserId, id],
      [userId, "123"],
    ]) {
      const notFound = { name: "NotFoundError" };
      await expect(goal.update(owner, target, trip())).rejects.toMatchObject(
        notFound,
      );
      await expect(goal.remove(owner, target)).rejects.toMatchObject(notFound);
    }
    const updated = await goal.update(userId, id, trip({ saved: "2.500,00" }));
    expect(updated.saved_cents).toBe(2500_00);
    await goal.remove(userId, id);
    expect(await goal.listByUser(userId)).toEqual([]);
  });

  it("é apagada junto com a conta", async () => {
    await goal.create(userId, trip());
    await database.query("DELETE FROM users WHERE id = $1", [userId]);
    expect(await goal.listByUser(userId)).toEqual([]);
  });
});

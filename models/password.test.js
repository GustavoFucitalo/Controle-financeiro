import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { comparePassword, DUMMY_HASH, hashPassword } from "./password.js";

describe("DUMMY_HASH", () => {
  // Um hash malformado é recusado na hora, e o tempo revelaria o e-mail.
  it("é um hash válido, com o mesmo custo dos reais", async () => {
    const real = await hashPassword("senha-qualquer");
    expect(DUMMY_HASH).toHaveLength(real.length);
    expect(bcrypt.getRounds(DUMMY_HASH)).toBe(bcrypt.getRounds(real));
  });

  it("não aceita nenhuma senha", async () => {
    expect(await comparePassword("", DUMMY_HASH)).toBe(false);
    expect(await comparePassword("senha-qualquer", DUMMY_HASH)).toBe(false);
  });
});

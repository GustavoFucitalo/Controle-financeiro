import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clientIp, readJson, withErrorHandler } from "./controller.js";

const SECRET = "Farmácia Secreta";

describe("withErrorHandler", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const run = (error) =>
    withErrorHandler(async () => {
      throw error;
    })();

  it("não põe dados do usuário no log nem na resposta", async () => {
    const error = Object.assign(new Error(`valor inválido: "${SECRET}"`), {
      code: "XX000",
      detail: `Failing row contains (${SECRET})`,
      where: `JSON data: ${SECRET}`,
    });
    const response = await run(error);

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain(SECRET);
    const logged = JSON.stringify(console.error.mock.calls);
    expect(logged).not.toContain(SECRET);
    // Continua dando para investigar: código do erro e caminho no código.
    expect(logged).toContain("XX000");
    expect(logged).toContain("controller.test.js");
  });

  it("não deixa escapar uma mensagem com várias linhas", async () => {
    await run(new Error(`primeira linha\n${SECRET}`));
    expect(JSON.stringify(console.error.mock.calls)).not.toContain(SECRET);
  });

  it.each(["22P05", "22021", "22007", "22008", "22009"])(
    "trata caractere ou data recusados pelo banco (%s) como dado inválido",
    async (code) => {
      const response = await run(Object.assign(new Error("x"), { code }));
      expect(response.status).toBe(400);
      expect(console.error).not.toHaveBeenCalled();
    },
  );
});

describe("withErrorHandler com o banco fora do ar", () => {
  it.each([
    "timeout exceeded when trying to connect",
    "Connection terminated unexpectedly",
  ])("responde 503 para %j", async (message) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await withErrorHandler(async () => {
      throw new Error(message);
    })();
    expect(response.status).toBe(503);
    vi.restoreAllMocks();
  });
});

describe("readJson", () => {
  const read = (body) =>
    readJson(new Request("http://localhost", { method: "POST", body }));

  it("devolve o objeto enviado", async () => {
    expect(await read('{"a":1}')).toEqual({ a: 1 });
  });

  it.each(["null", "1", '"texto"', "{quebrado", ""])(
    "devolve um objeto vazio para %j",
    async (body) => {
      expect(await read(body)).toEqual({});
    },
  );
});

describe("clientIp", () => {
  const ip = (headers) =>
    clientIp(new Request("http://localhost", { headers }));

  it("usa o primeiro IP informado pela hospedagem", () => {
    expect(ip({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })).toBe(
      "203.0.113.7",
    );
  });

  it("funciona sem o cabeçalho", () => {
    expect(ip({})).toBe("desconhecido");
  });
});

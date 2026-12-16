import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config.mjs";
import { securityHeaders } from "./security-headers.js";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const toObject = (headers) =>
  Object.fromEntries(headers.map(({ key, value }) => [key, value]));

describe("cabeçalhos de segurança", () => {
  it("valem para todas as páginas", async () => {
    const rules = await nextConfig.headers();
    const all = rules.find((rule) => rule.source === "/:path*");
    expect(all.headers).toEqual(securityHeaders());
  });

  it("impedem exibir o app em outro site e enviar dados para fora", () => {
    const headers = toObject(securityHeaders());
    const csp = headers["Content-Security-Policy"].split("; ");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
  });

  it("só liberam eval em desenvolvimento", () => {
    const csp = (options) =>
      toObject(securityHeaders(options))["Content-Security-Policy"];
    expect(csp()).not.toContain("unsafe-eval");
    expect(csp({ dev: true })).toContain("unsafe-eval");
  });

  it("não deixam a resposta da API em cache", async () => {
    const rules = await nextConfig.headers();
    const api = rules.find((rule) => rule.source === "/api/:path*");
    expect(toObject(api.headers)["Cache-Control"]).toBe("no-store");
  });
});

describe("arquivos com dados pessoais", () => {
  it.each([".gitignore", ".dockerignore"])(
    "%s ignora faturas e extratos",
    (file) => {
      const lines = read(file).split(/\r?\n/);
      expect(lines).toEqual(
        expect.arrayContaining(["*.csv", "*.ofx", "*.pdf"]),
      );
    },
  );

  it("o banco local só aceita conexões deste computador", () => {
    const ports = read("compose.yaml").match(/"[^"]*:5432"/g);
    expect(ports).toEqual(['"127.0.0.1:5432:5432"']);
  });
});

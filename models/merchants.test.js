import { describe, expect, it } from "vitest";
import { CATEGORY_KEYS } from "./categories.js";
import { normalizeName, suggestCategory } from "./merchants.js";

describe("normalizeName", () => {
  it("tira acentos, símbolos e maiúsculas", () => {
    expect(normalizeName(" Padaria*São João - SP ")).toBe(
      "padaria sao joao sp",
    );
  });
});

describe("suggestCategory", () => {
  it.each([
    ["Uber - NuPay", "transporte"],
    ["Uber Eats", "alimentacao"],
    ["Mercado*Mercadolivre", "compras"],
    ["Mercado Bom Preço", "alimentacao"],
    ["Amazon Prime", "assinaturas"],
    ["Amazon Br", "compras"],
    ["Google Youtubepremium", "assinaturas"],
    ["Farmácia Central", "saude"],
    ["Cinemark", "lazer"],
    ["Htm*Curso Online", "educacao"],
    ["Loja Qualquer", "outros"],
    // "tim" e "99" só valem como palavra inteira.
    ["Sentimento Flores", "outros"],
  ])("%s → %s", (name, category) => {
    expect(suggestCategory(name)).toBe(category);
    expect(CATEGORY_KEYS).toContain(category);
  });
});

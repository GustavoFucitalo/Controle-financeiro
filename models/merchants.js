/**
 * Sugestão de categoria pelo nome da loja na fatura do cartão. A primeira regra
 * que combina vale, então as mais específicas vêm antes ("uber eats" antes de
 * "uber", "mercado livre" antes de "mercado").
 */
const RULES = [
  [
    "assinaturas",
    /netflix|spotify|youtube|amazon prime|prime video|disney|hbo|globoplay|deezer|icloud|google one/,
  ],
  ["alimentacao", /uber eats|ifood|rappi/],
  [
    "compras",
    /mercado ?livre|amazon|shein|shopee|magalu|magazine luiza|aliexpress|renner|riachuelo/,
  ],
  [
    "transporte",
    /\b(uber|99|99app|99pop|posto|shell|ipiranga|estacionamento|metro|sem parar)\b/,
  ],
  ["saude", /farmacia|drogaria|drogasil|droga raia|laboratorio|\bclinica\b/],
  ["educacao", /\bcursos?\b|faculdade|universidade|udemy|alura|livraria/],
  ["lazer", /cinema|cinemark|ingresso|steam|playstation|xbox|teatro/],
  [
    "moradia",
    /telefonica|\b(vivo|claro|tim|enel|sabesp|cpfl|cemig|copel|aluguel|condominio)\b/,
  ],
  ["cuidados", /barbearia|\bsalao\b|cabeleireir|perfumaria|boticario/],
  [
    "alimentacao",
    /mercado|mercearia|hortifruti|padaria|restaurante|lanchonete|pizzaria|acougue|carrefour|assai|atacadao|\bcafe\b/,
  ],
];

/** "Mercado*MercadoLivre" → "mercado mercadolivre": sem acento nem símbolos. */
export function normalizeName(text) {
  return String(text)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function suggestCategory(name) {
  const normalized = normalizeName(name);
  return RULES.find(([, pattern]) => pattern.test(normalized))?.[0] ?? "outros";
}

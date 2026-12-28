import { ValidationError } from "./errors.js";

const MAX_CENTS = 100_000_000_000; // R$ 1 bilhão: limite de sanidade

/**
 * Converte o que o usuário digitou ("1.234,56", "1234.56", "R$ 50", 99.9) em centavos.
 * Com ponto e vírgula, o último é o decimal ("1,234.56"). "1,234" é
 * recusado: seria adivinhar entre mil e um real.
 */
export function parseToCents(
  input,
  { field = "valor", allowZero = false } = {},
) {
  let value;

  if (typeof input === "number") {
    value = input;
  } else if (typeof input === "string") {
    let text = input.replace(/R\$|\s/g, "").trim();
    const hasComma = text.includes(",");
    const hasDot = text.includes(".");

    if (hasComma && hasDot) {
      const [thousands, decimal] =
        text.lastIndexOf(",") > text.lastIndexOf(".") ? [".", ","] : [",", "."];
      text = text.replaceAll(thousands, "").replace(decimal, ".");
    } else if (hasComma && !/^[1-9]\d{0,2},\d{3}$/.test(text)) {
      text = text.replace(",", ".");
    } else if (hasDot && /^\d{1,3}(\.\d{3})+$/.test(text)) {
      text = text.replace(/\./g, "");
    }

    value = /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
  } else {
    value = NaN;
  }

  if (!Number.isFinite(value)) {
    throw new ValidationError(`O ${field} informado não é um número válido.`);
  }

  const cents = Math.round(value * 100);

  if (cents < 0 || (!allowZero && cents === 0)) {
    throw new ValidationError(`O ${field} precisa ser maior que zero.`);
  }
  if (cents > MAX_CENTS) {
    throw new ValidationError(`O ${field} informado é grande demais.`);
  }

  return cents;
}

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(cents) {
  return brl.format((cents ?? 0) / 100);
}

export function centsToInput(cents) {
  return ((cents ?? 0) / 100).toFixed(2).replace(".", ",");
}

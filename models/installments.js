import { lastDayOfMonth, monthOf, shiftMonth } from "./dates.js";
import { ValidationError } from "./errors.js";

/**
 * Gastos parcelados: uma parcela por mês, a partir do mês de `spent_on`.
 * Sem dependências de servidor: também é usado pelos componentes do navegador.
 */

export const MIN_INSTALLMENTS = 2;
/** 35 anos: o prazo mais longo comum em financiamento de imóvel. */
export const MAX_INSTALLMENTS = 420;
/** Até quantos meses à frente a 1ª parcela pode cair. */
export const MAX_MONTHS_AHEAD = 12;

/**
 * Última data aceita para um gasto: hoje, ou meses à frente no parcelado (a
 * compra já foi feita, mas a cobrança pode começar depois).
 */
export function maxSpentOn(recurrence, today) {
  return recurrence === "parcelado"
    ? lastDayOfMonth(shiftMonth(monthOf(today), MAX_MONTHS_AHEAD))
    : today;
}

/** Valida o número de parcelas (aceita o texto que vem do formulário). */
export function validateInstallments(input) {
  const value =
    typeof input === "string" && input.trim() !== "" ? Number(input) : input;
  if (
    !Number.isInteger(value) ||
    value < MIN_INSTALLMENTS ||
    value > MAX_INSTALLMENTS
  ) {
    throw new ValidationError(
      "O número de parcelas não é válido.",
      `Use um número inteiro entre ${MIN_INSTALLMENTS} e ${MAX_INSTALLMENTS}.`,
    );
  }
  return value;
}

/** Mês "AAAA-MM" da última parcela. */
export function lastInstallmentMonth({ spent_on, installments }) {
  return shiftMonth(monthOf(spent_on), installments - 1);
}

/** Número da parcela que cai no mês "AAAA-MM" (1 = a primeira; menor que 1 = não começou). */
export function installmentNumber({ spent_on }, month) {
  const [startYear, startMonth] = monthOf(spent_on).split("-").map(Number);
  const [year, monthNumber] = month.split("-").map(Number);
  return (year - startYear) * 12 + (monthNumber - startMonth) + 1;
}

/**
 * Projeção dos próximos meses: renda, gastos já comprometidos e uma estimativa
 * dos avulsos. Sem dependências de servidor nem de banco.
 */
import { monthOf, shiftMonth } from "./dates.js";
import { forecastMonth } from "./forecast.js";
import { installmentNumber } from "./installments.js";

/** Quantos meses anteriores entram na estimativa dos avulsos. */
const ESTIMATE_MONTHS = 3;

/** Renda do mês "AAAA-MM": a fixa mais as temporárias que valem nele. */
export function incomeInMonth({ baseCents, extraIncomes, month }) {
  return extraIncomes
    .filter((e) => e.start_month <= month && month <= e.end_month)
    .reduce((sum, e) => sum + e.amount_cents, baseCents);
}

/** Mesma regra de `expense.listByUser`, para gastos já carregados. */
export function countsInMonth(expense, month) {
  if (expense.recurrence === "avulso") {
    return monthOf(expense.billed_on ?? expense.spent_on) === month;
  }
  if (expense.recurrence === "parcelado") {
    const number = installmentNumber(expense, month);
    return number >= 1 && number <= expense.installments;
  }
  return true;
}

/**
 * Quanto costuma ir para avulsos: a média dos últimos meses completos que têm
 * algum. Sem nenhum, usa o maior entre o mês atual e o próximo (a fatura).
 */
export function estimateOneOffCents(expenses, currentMonth) {
  const totalIn = (month) =>
    expenses
      .filter((e) => e.recurrence === "avulso" && countsInMonth(e, month))
      .reduce((sum, e) => sum + e.amount_cents, 0);

  const past = Array.from({ length: ESTIMATE_MONTHS }, (_, i) =>
    totalIn(shiftMonth(currentMonth, -1 - i)),
  ).filter((total) => total > 0);

  if (past.length > 0) {
    return Math.round(past.reduce((sum, t) => sum + t, 0) / past.length);
  }
  return Math.max(totalIn(currentMonth), totalIn(shiftMonth(currentMonth, 1)));
}

/** Junta meses seguidos com a mesma sobra: [{ start, end, balanceCents }]. */
export function groupByBalance(months) {
  const periods = [];
  for (const { month, balanceCents } of months) {
    const last = periods.at(-1);
    if (last?.balanceCents === balanceCents) last.end = month;
    else periods.push({ start: month, end: month, balanceCents });
  }
  return periods;
}

/**
 * Um item por mês, a partir do próximo. Os avulsos são a estimativa, ou o que
 * já está lançado na fatura, se for maior.
 */
export function projectMonths({
  baseCents,
  extraIncomes,
  expenses,
  currentMonth,
  count = 12,
}) {
  const estimateCents = estimateOneOffCents(expenses, currentMonth);

  const months = Array.from({ length: count }, (_, i) => {
    const month = shiftMonth(currentMonth, i + 1);
    const incomeCents = incomeInMonth({ baseCents, extraIncomes, month });
    const known = forecastMonth({
      incomeCents,
      expenses: expenses.filter((e) => countsInMonth(e, month)),
    });
    const oneOffCents = Math.max(known.oneOffCents, estimateCents);
    const totalCents = known.fixedCents + known.installmentCents + oneOffCents;
    return {
      month,
      incomeCents,
      fixedCents: known.fixedCents,
      installmentCents: known.installmentCents,
      oneOffCents,
      totalCents,
      balanceCents: incomeCents - totalCents,
    };
  });

  return { estimateCents, months };
}

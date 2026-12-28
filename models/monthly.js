/** O que mostrar em cada mês do painel. Sem dependências de servidor nem de banco. */
import { formatMonthBR, lastDayOfMonth, monthOf, shiftMonth } from "./dates.js";
import { formatBRL } from "./money.js";
import { countsInMonth } from "./projection.js";
import { amountOn } from "./trend.js";

/** Até quantos meses para trás dá para escolher. */
const MAX_MONTHS_BACK = 24;

/**
 * Gastos que contam no mês. Do atual em diante, os ativos (`active`). Nos que
 * já passaram, os do histórico (`history`), com o valor da época: os fixos e
 * parcelados vêm com `locked`, porque editá-los mudaria o valor de hoje.
 */
export function expensesOfMonth({ active, history, month, currentMonth }) {
  if (month >= currentMonth) {
    return active.filter((e) => countsInMonth(e, month));
  }
  const lastDay = lastDayOfMonth(month);
  return history.flatMap((item) => {
    if (item.recurrence === "avulso") {
      return countsInMonth(item, month) ? [item] : [];
    }
    const amount_cents = amountOn(item, lastDay);
    return amount_cents > 0 ? [{ ...item, amount_cents, locked: true }] : [];
  });
}

/** Meses que dá para escolher: do próximo até o do primeiro gasto. */
export function monthOptions(history, currentMonth) {
  const first = history
    .map((e) => monthOf(e.billed_on ?? e.spent_on))
    .reduce((min, month) => (month < min ? month : min), currentMonth);
  const oldest = shiftMonth(currentMonth, -MAX_MONTHS_BACK);
  const options = [];
  for (
    let month = shiftMonth(currentMonth, 1);
    month >= first && month >= oldest;
    month = shiftMonth(month, -1)
  ) {
    options.push(month);
  }
  return options;
}

/** Variação em %, ou null se não havia nada antes para comparar. */
export const changePercent = (current, previous) =>
  previous > 0 ? ((current - previous) * 100) / previous : null;

/** Avisos do sino, do mais ao menos urgente: [{ title, detail, href }]. */
export function buildAlerts({ analysis, projection }) {
  if (analysis.incomeCents <= 0) {
    return [
      {
        title: "Informe sua renda",
        detail: "Com ela, mostramos quanto sobra e o que vem pela frente.",
        href: "/painel/transacoes",
      },
    ];
  }

  const alerts = [];
  if (analysis.balanceCents < 0) {
    alerts.push({
      title: `Faltam ${formatBRL(-analysis.balanceCents)} em ${formatMonthBR(analysis.month)}`,
      detail: "Os gastos passam da renda. Veja por onde começar.",
      href: "/painel/orcamento",
    });
  }
  const short = projection.months.find((m) => m.balanceCents < 0);
  if (short && short.month !== analysis.month) {
    alerts.push({
      title: `Pode faltar dinheiro em ${formatMonthBR(short.month)}`,
      detail: `Se nada mudar, faltam ${formatBRL(-short.balanceCents)}.`,
      href: "/painel/relatorios",
    });
  }
  const over = analysis.byCategory.filter((c) => c.excessCents > 0);
  if (over.length > 0) {
    alerts.push({
      title:
        over.length === 1
          ? "1 categoria acima da referência"
          : `${over.length} categorias acima da referência`,
      detail: over.map((c) => c.label).join(", "),
      href: "/painel/categorias",
    });
  }
  return alerts;
}

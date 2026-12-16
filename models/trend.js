/**
 * Evolução dos gastos mensais ao longo do tempo.
 *
 * Os gastos são recorrentes (valor por mês). Cada ponto do gráfico mostra o
 * total mensal dos gastos que estavam valendo no fim daquele período, a partir
 * do histórico: o gasto conta desde a data dele (`spent_on`) até o dia em que
 * foi excluído (`ended_on`), com o valor que tinha naquela época (`amounts`).
 *
 * Todas as datas são dias "AAAA-MM-DD" no fuso de Brasília (ver dates.js).
 */
import { toLocalISODate } from "./dates.js";

export const TREND_RANGES = [
  { key: "semana", label: "Semana", unit: "day", count: 7 },
  { key: "mes", label: "Mês", unit: "day", count: 30 },
  { key: "semestre", label: "Semestre", unit: "week", count: 26 },
  { key: "ano", label: "Ano", unit: "month", count: 12 },
  { key: "5anos", label: "5 anos", unit: "month", count: 60 },
];

const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const fromISO = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const toISO = (date) => date.toISOString().slice(0, 10);

const addDays = (date, days) =>
  new Date(date.getTime() + days * 24 * 60 * 60 * 1000);

/** Último dia do mês `offset` meses antes do mês de `date`. */
const endOfMonth = (date, offset = 0) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - offset + 1, 0));

const pad = (n) => String(n).padStart(2, "0");
const shortDay = (d) => `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}`;
const fullDay = (d) => `${shortDay(d)}/${d.getUTCFullYear()}`;
const shortMonth = (d) =>
  `${MONTHS[d.getUTCMonth()]}/${String(d.getUTCFullYear()).slice(2)}`;
const fullMonth = (d) => `${MONTHS[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;

/** Períodos do intervalo, do mais antigo ao atual (o último termina hoje). */
function buildBuckets({ unit, count }, today) {
  const buckets = [];
  for (let i = count - 1; i >= 0; i--) {
    if (unit === "day") {
      const end = addDays(today, -i);
      buckets.push({ end, label: shortDay(end), title: fullDay(end) });
    } else if (unit === "week") {
      const end = addDays(today, -7 * i);
      const start = addDays(end, -6);
      buckets.push({
        end,
        label: shortDay(end),
        title: `Semana de ${shortDay(start)} a ${fullDay(end)}`,
      });
    } else {
      const end = i === 0 ? today : endOfMonth(today, i);
      buckets.push({ end, label: shortMonth(end), title: fullMonth(end) });
    }
  }
  return buckets.map((b) => ({ ...b, end: toISO(b.end) }));
}

/**
 * Valor mensal de um gasto no dia `day` (0 se ainda não existia ou já tinha
 * sido excluído). `amounts` vem em ordem cronológica.
 */
export function amountOn(item, day) {
  if (item.spent_on > day) return 0;
  if (item.ended_on && item.ended_on <= day) return 0;
  const { amounts } = item;
  let amount = amounts[0]?.amount_cents ?? 0;
  for (const a of amounts) {
    if (a.effective_on > day) break;
    amount = a.amount_cents;
  }
  return Number(amount);
}

/** Série de um intervalo: o total mensal no fim de cada período. */
export function buildSpendingTrend(history, range, now = new Date()) {
  const today = fromISO(toLocalISODate(now));
  const points = buildBuckets(range, today).map((bucket) => ({
    label: bucket.label,
    title: bucket.title,
    cents: history.reduce((sum, item) => sum + amountOn(item, bucket.end), 0),
  }));

  const startCents = points[0].cents;
  const endCents = points.at(-1).cents;
  const changeCents = endCents - startCents;

  return {
    key: range.key,
    label: range.label,
    points,
    startCents,
    endCents,
    changeCents,
    changePercent: startCents > 0 ? (changeCents * 100) / startCents : null,
  };
}

/** Séries de todos os intervalos do filtro, prontas para o gráfico. */
export function buildSpendingTrends(history, now = new Date()) {
  return TREND_RANGES.map((range) => buildSpendingTrend(history, range, now));
}

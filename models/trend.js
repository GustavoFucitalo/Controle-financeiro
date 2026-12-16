/**
 * Evolução dos gastos ao longo do tempo.
 *
 * Cada ponto do gráfico mostra o gasto do mês no fim daquele período:
 * - fixos (`recurrence: "mensal"`): o total mensal dos que estavam valendo,
 *   a partir do histórico. O gasto conta desde a data dele (`spent_on`) até o
 *   dia em que foi excluído (`ended_on`), com o valor da época (`amounts`);
 * - parcelados: contam como os fixos, mas só até o mês da última parcela;
 * - avulsos: a soma dos que aconteceram naquele mês até aquele dia.
 * Nos filtros por dia e por semana, os avulsos acumulam e zeram a cada mês.
 *
 * Todas as datas são dias "AAAA-MM-DD" no fuso de Brasília (ver dates.js).
 */
import { monthOf, toLocalISODate } from "./dates.js";
import { lastInstallmentMonth } from "./installments.js";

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
 * Valor mensal de um gasto fixo ou parcelado no dia `day` (0 se ainda não
 * existia, já tinha sido excluído ou as parcelas acabaram). `amounts` vem em ordem cronológica.
 */
export function amountOn(item, day) {
  if (item.spent_on > day) return 0;
  if (item.ended_on && item.ended_on <= day) return 0;
  if (item.installments && monthOf(day) > lastInstallmentMonth(item)) return 0;
  const { amounts } = item;
  let amount = amounts[0]?.amount_cents ?? 0;
  for (const a of amounts) {
    if (a.effective_on > day) break;
    amount = a.amount_cents;
  }
  return Number(amount);
}

/**
 * Avulso que conta no dia `day`: do mesmo mês e até aquele dia. Na fatura do
 * cartão, vale o vencimento (`billed_on`).
 */
function oneOffCounts(item, day) {
  const countsOn = item.billed_on ?? item.spent_on;
  return countsOn <= day && monthOf(countsOn) === monthOf(day);
}

/**
 * Série de um intervalo: o gasto do mês no fim de cada período.
 * `changeCents` e `changePercent` são a variação dos fixos e parcelados.
 */
export function buildSpendingTrend(history, range, now = new Date()) {
  const today = fromISO(toLocalISODate(now));
  const fixed = history.filter((item) => item.recurrence !== "avulso");
  const oneOff = history.filter((item) => item.recurrence === "avulso");

  const points = buildBuckets(range, today).map((bucket) => {
    const fixedCents = fixed.reduce(
      (sum, item) => sum + amountOn(item, bucket.end),
      0,
    );
    const oneOffCents = oneOff
      .filter((item) => oneOffCounts(item, bucket.end))
      .reduce((sum, item) => sum + Number(item.amount_cents), 0);
    return {
      label: bucket.label,
      title: bucket.title,
      fixedCents,
      oneOffCents,
      cents: fixedCents + oneOffCents,
    };
  });

  const startCents = points[0].cents;
  const endCents = points.at(-1).cents;
  // Só fixos e parcelados: os avulsos zeram a cada mês, e a virada pareceria uma queda.
  const startFixedCents = points[0].fixedCents;
  const changeCents = points.at(-1).fixedCents - startFixedCents;

  return {
    key: range.key,
    label: range.label,
    points,
    startCents,
    endCents,
    changeCents,
    changePercent:
      startFixedCents > 0 ? (changeCents * 100) / startFixedCents : null,
  };
}

/** Séries de todos os intervalos do filtro, prontas para o gráfico. */
export function buildSpendingTrends(history, now = new Date()) {
  return TREND_RANGES.map((range) => buildSpendingTrend(history, range, now));
}

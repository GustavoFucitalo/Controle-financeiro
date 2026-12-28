/**
 * Datas de calendário ("AAAA-MM-DD") no fuso de Brasília. Servidor (UTC) e
 * navegador concordam sobre o dia de cada gasto, e o banco usa o mesmo fuso.
 */

export const TIME_ZONE = "America/Sao_Paulo";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Dia (AAAA-MM-DD) de um instante, no fuso de Brasília. */
export function toLocalISODate(value = new Date()) {
  return dayFormatter.format(new Date(value));
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Confere formato e se o dia existe (recusa 2026-02-30). */
export function isValidISODate(text) {
  const match = ISO_DATE_RE.exec(String(text));
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

/** "2026-12-14" → "14/12/2026". */
export function formatDateBR(iso) {
  const [y, m, d] = String(iso).split("-");
  return `${d}/${m}/${y}`;
}

const MONTH_NAMES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Mês "AAAA-MM" válido (entre 1900 e 2199). */
export function isValidMonth(text) {
  const match = MONTH_RE.exec(String(text));
  const year = Number(match?.[1]);
  return year >= 1900 && year <= 2199;
}

/** Mês "AAAA-MM" de um dia "AAAA-MM-DD". */
export const monthOf = (isoDate) => String(isoDate).slice(0, 7);

/** Soma `delta` meses a "AAAA-MM". */
export function shiftMonth(month, delta) {
  const [y, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
}

/** Primeiro dia do mês e primeiro dia do mês seguinte ("AAAA-MM-DD"). */
export function monthBounds(month) {
  return { start: `${month}-01`, next: `${shiftMonth(month, 1)}-01` };
}

/**
 * Mesmo dia, `delta` meses depois. Se o mês não tem esse dia, usa o último:
 * "2027-01-31" + 1 → "2027-02-28".
 */
export function shiftDate(isoDate, delta) {
  const month = shiftMonth(monthOf(isoDate), delta);
  const sameDay = `${month}${isoDate.slice(7)}`;
  const lastDay = lastDayOfMonth(month);
  return sameDay < lastDay ? sameDay : lastDay;
}

/** Soma `delta` dias: "2026-12-31" + 1 → "2027-01-01". */
export function shiftDay(isoDate, delta) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

/** Último dia do mês: "2026-02" → "2026-02-28". */
export function lastDayOfMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

/** "2026-12" → "dezembro de 2026". */
export function formatMonthBR(month) {
  const [y, m] = month.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} de ${y}`;
}

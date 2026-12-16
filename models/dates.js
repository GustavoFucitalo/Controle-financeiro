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

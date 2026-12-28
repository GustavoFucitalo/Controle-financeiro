/** Contas do calendário. Um valor é um mês ("AAAA-MM") ou um dia ("AAAA-MM-DD"). */
import {
  isValidISODate,
  isValidMonth,
  lastDayOfMonth,
  monthOf,
  shiftDate,
  shiftDay,
  shiftMonth,
} from "@/models/dates.js";

const YEARS = { first: "1900-01-01", last: "2199-12-31" };

/** Primeiro e último valor que o campo aceita. */
export function rangeOf(type, min, max) {
  const cut = (iso) => (type === "month" ? monthOf(iso) : iso);
  return { min: min || cut(YEARS.first), max: max || cut(YEARS.last) };
}

export const clamp = (value, { min, max }) =>
  value < min ? min : value > max ? max : value;

/** Onde o calendário abre: no valor do campo ou, sem um válido, em `today`. */
export function startValue(type, value, today, range) {
  const valid =
    type === "month" ? isValidMonth(value) : isValidISODate(value ?? "");
  const fallback = type === "month" ? monthOf(today) : today;
  return clamp(valid ? value : fallback, range);
}

/** Soma meses a um mês ou a um dia. */
export const addMonths = (value, delta) =>
  value.length === 7 ? shiftMonth(value, delta) : shiftDate(value, delta);

/** Os 12 meses do ano de `value`. */
export const monthsOfYear = (value) =>
  Array.from(
    { length: 12 },
    (_, i) => `${value.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`,
  );

/** Os dias do mês, com `blanks` espaços antes do dia 1 (semana começa no domingo). */
export function daysOfMonth(month) {
  const count = Number(lastDayOfMonth(month).slice(8));
  return {
    blanks: new Date(`${month}-01T00:00:00Z`).getUTCDay(),
    days: Array.from({ length: count }, (_, i) => shiftDay(`${month}-01`, i)),
  };
}

/** Novo valor ao usar uma tecla na grade de dias ou de meses, ou null. */
export function moveByKey(key, value, grid) {
  const step = (cells) =>
    grid === "days" ? shiftDay(value, cells) : addMonths(value, cells);
  const page = grid === "days" ? 1 : 12;
  switch (key) {
    case "ArrowLeft":
      return step(-1);
    case "ArrowRight":
      return step(1);
    case "ArrowUp":
      return step(grid === "days" ? -7 : -4);
    case "ArrowDown":
      return step(grid === "days" ? 7 : 4);
    case "PageUp":
      return addMonths(value, -page);
    case "PageDown":
      return addMonths(value, page);
    default:
      return null;
  }
}

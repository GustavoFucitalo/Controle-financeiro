"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  addMonths,
  clamp,
  daysOfMonth,
  monthsOfYear,
  moveByKey,
  rangeOf,
  startValue,
} from "@/lib/calendar.js";
import {
  formatDateBR,
  formatMonthBR,
  monthOf,
  toLocalISODate,
} from "@/models/dates.js";
import Icon from "./Icon.js";

const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];
const MARGIN = 8;

/**
 * Campo de mês (`type="month"`) ou de dia (`type="date"`) com o calendário do
 * app no lugar do que vem no navegador. Dá para digitar direto no campo.
 * `onChange` recebe o valor: "AAAA-MM" ou "AAAA-MM-DD".
 */
export default function DateField({
  label,
  hideLabel = false,
  type,
  value,
  onChange,
  min,
  max,
}) {
  const id = useId();
  const boxRef = useRef(null);
  const wasOpen = useRef(false);
  const [open, setOpen] = useState(false);

  const openFromKeyboard = (e) => {
    // Teclas que abririam o calendário do navegador.
    if (
      e.key === "F4" ||
      e.key === " " ||
      (e.altKey && e.key === "ArrowDown")
    ) {
      e.preventDefault();
      setOpen(true);
    }
  };

  return (
    <div className="date-field">
      <label htmlFor={id} className={hideLabel ? "visually-hidden" : undefined}>
        {label}
      </label>
      <div className="date-box" ref={boxRef}>
        <input
          id={id}
          type={type}
          placeholder={type === "month" ? "AAAA-MM" : "AAAA-MM-DD"}
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value)}
          onClick={(e) => e.preventDefault()}
          onKeyDown={openFromKeyboard}
          required
        />
        <button
          type="button"
          className="date-open"
          aria-label={`Abrir calendário: ${label}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          // O toque fora fecha o calendário antes do clique chegar aqui.
          onPointerDown={() => (wasOpen.current = open)}
          onClick={() => {
            setOpen(!wasOpen.current);
            wasOpen.current = false;
          }}
        >
          <Icon name="calendar" size={18} />
        </button>
      </div>
      {open && (
        <Calendar
          label={label}
          type={type}
          value={value}
          range={rangeOf(type, min, max)}
          boxRef={boxRef}
          onPick={onChange}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function Calendar({ label, type, value, range, boxRef, onPick, onClose }) {
  const ref = useRef(null);
  const moveFocus = useRef(true);
  const [today] = useState(() => toLocalISODate());
  const [active, setActive] = useState(() =>
    startValue(type, value, today, range),
  );
  const [grid, setGrid] = useState(type === "month" ? "months" : "days");

  // Embaixo do campo; sem espaço, em cima. Nunca sai da tela.
  const place = useCallback(() => {
    const panel = ref.current;
    const box = boxRef.current?.getBoundingClientRect();
    if (!panel || !box) return;
    const { offsetWidth: width, offsetHeight: height } = panel;
    const { clientWidth, clientHeight } = document.documentElement;
    const fitsBelow = box.bottom + height + MARGIN <= clientHeight;
    const top = fitsBelow ? box.bottom + 4 : box.top - height - 4;
    const fit = (position, size, total) =>
      Math.max(MARGIN, Math.min(position, total - size - MARGIN));
    panel.style.top = `${fit(top, height, clientHeight)}px`;
    panel.style.left = `${fit(box.left, width, clientWidth)}px`;
  }, [boxRef]);

  useEffect(() => {
    const panel = ref.current;
    if (!panel.matches(":popover-open")) panel.showPopover();
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [place]);

  useEffect(() => {
    place();
    if (moveFocus.current) {
      ref.current
        .querySelector('.calendar-cell[tabindex="0"]')
        ?.focus({ preventScroll: true });
    }
    moveFocus.current = false;
  }, [active, grid, place]);

  const go = (next, focus) => {
    moveFocus.current = focus;
    setActive(clamp(next, range));
  };
  const pick = (next) => {
    onPick(next);
    // Fechar assim devolve o foco para onde ele estava.
    ref.current.hidePopover();
  };
  const pickCell = (cell) => {
    if (type === "date" && grid === "months") {
      moveFocus.current = true;
      setActive(clamp(`${cell}-01`, range));
      setGrid("days");
    } else pick(cell);
  };
  const onKeyDown = (e) => {
    const next = moveByKey(e.key, active, grid);
    if (next === null) return;
    e.preventDefault();
    go(next, true);
  };

  const month = monthOf(active);
  const page = grid === "days" ? 1 : 12;
  // Compara só o pedaço em comum: um ano, um mês ou um dia.
  const outside = (cell) =>
    cell < range.min.slice(0, cell.length) ||
    cell > range.max.slice(0, cell.length);
  const pageLength = grid === "days" ? 7 : 4;
  const pageOutside = (delta) =>
    outside(addMonths(active, delta).slice(0, pageLength));
  const { blanks, days } = daysOfMonth(month);
  const cells = grid === "days" ? days : monthsOfYear(active);
  const now = type === "month" ? monthOf(today) : today;
  const title = grid === "days" ? formatMonthBR(month) : active.slice(0, 4);
  const pageName = grid === "days" ? "Mês" : "Ano";

  return (
    <div
      ref={ref}
      popover="auto"
      className="calendar"
      role="dialog"
      aria-label={label}
      onToggle={(e) => e.newState === "closed" && onClose()}
    >
      <div className="calendar-head">
        <button
          type="button"
          className="calendar-nav"
          aria-label={`${pageName} anterior`}
          disabled={pageOutside(-page)}
          onClick={() => go(addMonths(active, -page), false)}
        >
          ‹
        </button>
        {grid === "days" ? (
          <button
            type="button"
            className="calendar-title"
            data-tip="Escolher o mês"
            onClick={() => {
              moveFocus.current = true;
              setGrid("months");
            }}
          >
            {title}
          </button>
        ) : (
          <strong className="calendar-title" aria-live="polite">
            {title}
          </strong>
        )}
        <button
          type="button"
          className="calendar-nav"
          aria-label={pageName === "Ano" ? "Próximo ano" : "Próximo mês"}
          disabled={pageOutside(page)}
          onClick={() => go(addMonths(active, page), false)}
        >
          ›
        </button>
      </div>

      <div className={`calendar-grid ${grid}`} onKeyDown={onKeyDown}>
        {grid === "days" && (
          <>
            {WEEKDAYS.map((day, i) => (
              <span key={i} className="calendar-weekday" aria-hidden="true">
                {day}
              </span>
            ))}
            {blanks > 0 && <span style={{ gridColumn: `span ${blanks}` }} />}
          </>
        )}
        {cells.map((cell) => (
          <button
            key={cell}
            type="button"
            className="calendar-cell"
            aria-label={
              grid === "days" ? formatDateBR(cell) : formatMonthBR(cell)
            }
            aria-pressed={value !== "" && value.startsWith(cell)}
            aria-current={today.startsWith(cell) ? "date" : undefined}
            tabIndex={active.startsWith(cell) ? 0 : -1}
            disabled={outside(cell)}
            onClick={() => pickCell(cell)}
          >
            {grid === "days"
              ? Number(cell.slice(8))
              : formatMonthBR(cell).slice(0, 3)}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="calendar-now"
        disabled={outside(now)}
        onClick={() => pick(now)}
      >
        {type === "month" ? "Este mês" : "Hoje"}
      </button>
    </div>
  );
}

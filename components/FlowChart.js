"use client";

import { useState } from "react";
import { compactBRL, labelIndexes, niceMax } from "@/lib/chart.js";
import { formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";
import Icon from "./Icon.js";

const RANGES = [
  { count: 6, label: "6 meses" },
  { count: 12, label: "12 meses" },
];

/**
 * Receitas e despesas do mês atual e dos próximos. `month`: o mês da página,
 * mostrado na legenda enquanto nenhum ponto é apontado.
 */
export default function FlowChart({ series, month }) {
  const [count, setCount] = useState(6);
  const [active, setActive] = useState(null);

  const points = series.slice(0, count);
  const last = points.length - 1;
  const top = niceMax(
    Math.max(...points.flatMap((p) => [p.incomeCents, p.totalCents])),
  );
  const x = (i) => (i / last) * 100;
  const y = (cents) => 100 - (cents / top) * 100;
  const path = (key) =>
    points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p[key])}`).join(" ");
  const lines = [
    { key: "incomeCents", name: "income", label: "Receitas" },
    { key: "totalCents", name: "spent", label: "Despesas" },
  ];
  const initial = Math.max(
    0,
    points.findIndex((p) => p.month === month),
  );
  const shown = points[active ?? initial];

  function handlePointer(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    setActive(Math.min(last, Math.max(0, Math.round(ratio * last))));
  }

  function handleKey(event) {
    const moves = { ArrowLeft: -1, ArrowRight: 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive((i) =>
      Math.min(last, Math.max(0, (i ?? initial) + moves[event.key])),
    );
  }

  return (
    <section className="card flow">
      <div className="card-head">
        <h2>
          <Icon name="chart" />
          Seu financeiro em visão geral
        </h2>
        <div className="segmented" role="group" aria-label="Período do gráfico">
          {RANGES.map((r) => (
            <button
              key={r.count}
              type="button"
              className={r.count === count ? "selected" : ""}
              aria-pressed={r.count === count}
              onClick={() => {
                setCount(r.count);
                setActive(null);
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="trend-chart flow-chart">
        <div className="trend-y" aria-hidden="true">
          {[top, top / 2, 0].map((v) => (
            <span key={v} style={{ top: `${y(v)}%` }}>
              {compactBRL.format(v / 100)}
            </span>
          ))}
        </div>
        <div
          className="trend-plot"
          tabIndex={0}
          role="img"
          aria-label={`Receitas e despesas de ${formatMonthBR(points[0].month)} a ${formatMonthBR(points[last].month)}. Use as setas para ver cada mês abaixo do gráfico.`}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActive(null)}
          onKeyDown={handleKey}
          onBlur={() => setActive(null)}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {[0, 50, 100].map((g) => (
              <line
                key={g}
                className="trend-grid"
                x1="0"
                x2="100"
                y1={g}
                y2={g}
              />
            ))}
            {lines.map((l) => (
              <g key={l.key} className={`flow-${l.name}`}>
                <path
                  className="trend-area"
                  d={`${path(l.key)} L100,100 L0,100 Z`}
                />
                <path className="trend-line" d={path(l.key)} />
              </g>
            ))}
          </svg>
          {active != null && (
            <span
              className="trend-crosshair"
              style={{ left: `${x(active)}%` }}
            />
          )}
          {lines.map((l) =>
            points.map((p, i) => (
              <span
                key={`${l.key}-${p.month}`}
                className={`trend-dot flow-${l.name}`}
                style={{ left: `${x(i)}%`, top: `${y(p[l.key])}%` }}
              />
            )),
          )}
        </div>
        <div className="trend-x" aria-hidden="true">
          {labelIndexes(points.length).map((i) => (
            <span
              key={i}
              className={i === 0 ? "first" : i === last ? "last" : ""}
              style={{ left: `${x(i)}%` }}
            >
              {shortMonth(points[i].month)}
            </span>
          ))}
        </div>
      </div>

      <div className="flow-legend" aria-live="polite">
        <span className="flow-month">{formatMonthBR(shown.month)}</span>
        {lines.map((l) => (
          <span key={l.key}>
            <span className={`dot flow-${l.name}`} aria-hidden="true" />
            {l.label} <strong>{formatBRL(shown[l.key])}</strong>
          </span>
        ))}
      </div>
      <p className="muted small">
        Mês atual e previsão dos próximos, com os fixos, as parcelas e uma
        estimativa dos avulsos.
      </p>
    </section>
  );
}

/** "2027-01" → "jan". */
const shortMonth = (month) => formatMonthBR(month).slice(0, 3);

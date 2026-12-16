"use client";

import { useState } from "react";
import { formatBRL } from "@/models/money.js";

const compactBRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Topo "redondo" do eixo Y (1, 2, 2,5 ou 5 × 10^n), sempre acima do máximo. */
function niceMax(cents) {
  if (cents <= 0) return 100_00;
  const magnitude = 10 ** Math.floor(Math.log10(cents));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= cents);
  return step * magnitude;
}

/** Até `max` rótulos no eixo X, sempre incluindo o primeiro e o último. */
function labelIndexes(length, max = 6) {
  if (length <= max) return [...Array(length).keys()];
  const step = Math.ceil((length - 1) / (max - 1));
  const indexes = [];
  for (let i = 0; i < length - 1; i += step) indexes.push(i);
  if (length - 1 - indexes.at(-1) < step / 2) indexes.pop();
  indexes.push(length - 1);
  return indexes;
}

/** Variação dos fixos e parcelas entre o início e o fim do período. */
function Variation({ trend }) {
  const { changeCents, changePercent } = trend;
  if (changeCents === 0) {
    return (
      <span className="trend-change muted">
        → fixos e parcelas estáveis no período
      </span>
    );
  }
  const up = changeCents > 0;
  return (
    <span className={`trend-change ${up ? "negative" : "positive"}`}>
      {up ? "▲" : "▼"} {up ? "+" : "−"}
      {formatBRL(Math.abs(changeCents))}
      {changePercent != null &&
        ` (${up ? "+" : "−"}${Math.abs(changePercent).toLocaleString("pt-BR", {
          maximumFractionDigits: 1,
        })}%)`}{" "}
      <span className="muted">nos fixos e parcelas no período</span>
    </span>
  );
}

/** Gráfico de linha com o total de gastos mensais e filtro de período. */
export default function SpendingTrend({ trends }) {
  const [rangeKey, setRangeKey] = useState("ano");
  const [active, setActive] = useState(null);

  const trend = trends.find((t) => t.key === rangeKey) ?? trends[0];
  const { points } = trend;
  const last = points.length - 1;
  const top = niceMax(Math.max(...points.map((p) => p.cents)));
  const hasData = points.some((p) => p.cents > 0);

  // Coordenadas em % do gráfico (0–100), o SVG estica para a largura do card.
  const x = (i) => (last === 0 ? 50 : (i / last) * 100);
  const y = (cents) => 100 - (cents / top) * 100;
  const line = points
    .map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.cents)}`)
    .join(" ");
  const area = `${line} L100,100 L0,100 Z`;

  const shown = active != null ? points[active] : null;

  function selectRange(key) {
    setRangeKey(key);
    setActive(null);
  }

  function handlePointer(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    setActive(Math.min(last, Math.max(0, Math.round(ratio * last))));
  }

  function handleKey(event) {
    const moves = { ArrowLeft: -1, ArrowRight: 1 };
    if (event.key in moves) {
      event.preventDefault();
      setActive((i) =>
        Math.min(last, Math.max(0, (i ?? last) + moves[event.key])),
      );
    } else if (event.key === "Home") setActive(0);
    else if (event.key === "End") setActive(last);
    else if (event.key === "Escape") setActive(null);
  }

  return (
    <section className="card trend">
      <div className="trend-head">
        <div>
          <h2>Evolução mensal</h2>
          <p className="muted small">
            Gasto de cada mês: fixos + parcelas + avulsos acumulados no mês
          </p>
        </div>
        <div className="segmented" role="group" aria-label="Período do gráfico">
          {trends.map((t) => (
            <button
              key={t.key}
              type="button"
              className={t.key === trend.key ? "selected" : ""}
              aria-pressed={t.key === trend.key}
              onClick={() => selectRange(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {!hasData ? (
        <p className="muted trend-empty">
          Cadastre seus gastos para acompanhar a evolução aqui.
        </p>
      ) : (
        <>
          <div className="trend-stats">
            <strong className="trend-total">{formatBRL(trend.endCents)}</strong>
            <span className="muted small">neste mês</span>
            <Variation trend={trend} />
          </div>

          <div className="trend-chart">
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
              aria-label={`Gastos do mês (${trend.label}): de ${formatBRL(
                trend.startCents,
              )} em ${points[0].title} para ${formatBRL(
                trend.endCents,
              )} em ${points[last].title}. Use as setas para ver cada ponto.`}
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
                <path className="trend-area" d={area} />
                <path className="trend-line" d={line} />
              </svg>

              <span
                className="trend-dot end"
                style={{ left: `${x(last)}%`, top: `${y(trend.endCents)}%` }}
              />

              {shown && (
                <>
                  <span
                    className="trend-crosshair"
                    style={{ left: `${x(active)}%` }}
                  />
                  <span
                    className="trend-dot"
                    style={{ left: `${x(active)}%`, top: `${y(shown.cents)}%` }}
                  />
                  <div
                    className={`trend-tooltip ${x(active) > 60 ? "left" : ""}`}
                    style={{ left: `${x(active)}%` }}
                    role="status"
                  >
                    <strong>{formatBRL(shown.cents)}</strong>
                    <span className="muted small">{shown.title}</span>
                    <span className="trend-split small">
                      Fixos e parcelas {formatBRL(shown.fixedCents)} · Avulsos{" "}
                      {formatBRL(shown.oneOffCents)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="trend-x" aria-hidden="true">
              {labelIndexes(points.length).map((i) => (
                <span
                  key={i}
                  className={i === 0 ? "first" : i === last ? "last" : ""}
                  style={{ left: `${x(i)}%` }}
                >
                  {points[i].label}
                </span>
              ))}
            </div>
          </div>

          <details className="trend-table">
            <summary className="small muted">Ver valores em tabela</summary>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Período</th>
                    <th>Fixos e parcelas</th>
                    <th>Avulsos</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((p) => (
                    <tr key={p.title}>
                      <td>{p.title}</td>
                      <td>{formatBRL(p.fixedCents)}</td>
                      <td>{formatBRL(p.oneOffCents)}</td>
                      <td>{formatBRL(p.cents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}

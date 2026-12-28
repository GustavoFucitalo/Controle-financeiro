import { categorySlices } from "@/lib/chart.js";
import { formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";
import Icon from "./Icon.js";

/** Espaço entre as fatias, em % da volta. */
const GAP = 0.7;

const percentText = (percent) =>
  `${percent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

/** Despesas do mês por categoria. `showAmounts`: também em reais. */
export default function CategoryDonut({ analysis, showAmounts = false }) {
  const { totalCents, byCategory, month } = analysis;
  const slices = categorySlices(byCategory, totalCents);
  const offsets = slices.map((_, i) =>
    slices.slice(0, i).reduce((sum, s) => sum + s.percent, 0),
  );

  return (
    <section className="card donut-card">
      <div className="card-head">
        <h2>
          <Icon name="tag" />
          Despesas por categoria
        </h2>
      </div>
      {slices.length === 0 ? (
        <p className="muted">Nenhum gasto em {formatMonthBR(month)}.</p>
      ) : (
        <div className="donut-body">
          <div className="donut">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              {slices.map((s, i) => (
                <circle
                  key={s.key}
                  cx="50"
                  cy="50"
                  r="41"
                  pathLength="100"
                  style={{ stroke: s.color }}
                  strokeDasharray={`${slices.length > 1 ? Math.max(s.percent - GAP, 0.3) : 100} 100`}
                  strokeDashoffset={-offsets[i]}
                >
                  <title>{`${s.label}: ${formatBRL(s.cents)}`}</title>
                </circle>
              ))}
            </svg>
            <div className="donut-center">
              <strong>{formatBRL(totalCents)}</strong>
              <span className="muted small">Total</span>
            </div>
          </div>
          <ul className="donut-legend">
            {slices.map((s) => (
              <li key={s.key}>
                <span
                  className="dot"
                  style={{ background: s.color }}
                  aria-hidden="true"
                />
                <span>
                  {s.label}
                  <span className="muted small">
                    {percentText(s.percent)}
                    {showAmounts && ` · ${formatBRL(s.cents)}`}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

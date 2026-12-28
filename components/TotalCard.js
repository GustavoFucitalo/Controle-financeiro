import { formatBRL } from "@/models/money.js";
import Icon from "./Icon.js";

/**
 * Total do mês e do que ele é feito. `parts`: [{ label, cents, color }]; as
 * vazias não aparecem. `children`: ações ou um texto, abaixo.
 */
export default function TotalCard({
  tone,
  icon,
  title,
  sign,
  cents,
  parts,
  children,
}) {
  const value = `${cents > 0 ? `${sign} ` : ""}${formatBRL(cents)}`;
  const shown = parts.filter((p) => p.cents > 0);
  return (
    <section className={`card total-card ${tone}`}>
      <div className="total-head">
        <span className="stat-icon">
          <Icon name={icon} size={26} />
        </span>
        <div className="stat-body">
          <h2>{title}</h2>
          <strong className="stat-value" style={{ "--chars": value.length }}>
            {value}
          </strong>
        </div>
      </div>
      {shown.length > 0 && (
        <>
          <div className="total-bar" aria-hidden="true">
            {shown.map((p) => (
              <span
                key={p.label}
                style={{ flexGrow: p.cents, background: p.color }}
              />
            ))}
          </div>
          <ul className="total-parts">
            {shown.map((p) => (
              <li key={p.label}>
                <span className="muted small">
                  <span
                    className="dot"
                    style={{ background: p.color }}
                    aria-hidden="true"
                  />
                  {p.label}
                </span>
                <strong>{formatBRL(p.cents)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {children}
    </section>
  );
}

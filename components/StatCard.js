import Icon from "./Icon.js";

/**
 * Card de um total do mês. `change`: { text, up, good } em relação ao mês
 * anterior, ou null. `values`: os próximos meses, para a linha do canto.
 */
export default function StatCard({
  tone,
  icon,
  label,
  value,
  change,
  values,
  negative = false,
}) {
  return (
    <section className={`card stat ${tone}`}>
      <span className="stat-icon">
        <Icon name={icon} size={30} />
      </span>
      <div className="stat-body">
        <h2>{label}</h2>
        <strong className={`stat-value ${negative ? "negative" : ""}`}>
          {value}
        </strong>
        {change ? (
          <p className="small">
            <span className={change.good ? "positive" : "negative"}>
              {change.up ? "▲" : "▼"} {change.text}
            </span>{" "}
            em relação ao mês anterior
          </p>
        ) : (
          <p className="small muted">Sem mudança a comparar</p>
        )}
      </div>
      <Sparkline values={values} />
    </section>
  );
}

function Sparkline({ values }) {
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const d = values
    .map((v, i) => {
      const x = (i * 100) / (values.length - 1);
      const y = range === 0 ? 20 : 37 - ((v - min) * 34) / range;
      return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      className="sparkline"
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      role="img"
      aria-label="Previsão dos próximos meses"
    >
      <title>Previsão dos próximos meses</title>
      <path className="sparkline-area" d={`${d} L100,40 L0,40 Z`} />
      <path className="sparkline-line" d={d} />
    </svg>
  );
}

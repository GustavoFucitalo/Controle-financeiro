import Icon from "./Icon.js";

/**
 * Card de um total do mês. `change`: { text, up, good } em relação ao mês
 * anterior, ou null.
 */
export default function StatCard({
  tone,
  icon,
  label,
  value,
  change,
  negative = false,
}) {
  return (
    <section className={`card stat ${tone}`}>
      <span className="stat-icon">
        <Icon name={icon} size={30} />
      </span>
      <div className="stat-body">
        <h2>{label}</h2>
        <strong
          className={`stat-value ${negative ? "negative" : ""}`}
          style={{ "--chars": value.length }}
        >
          {value}
        </strong>
        {change && (
          <p className="small">
            <span className={change.good ? "positive" : "negative"}>
              {change.up ? "▲" : "▼"} {change.text}
            </span>{" "}
            em relação ao mês anterior
          </p>
        )}
      </div>
    </section>
  );
}

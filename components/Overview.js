import { formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";

/**
 * O número principal do painel: quanto sobra (ou falta) no mês do diagnóstico,
 * e para onde a renda vai. `incomeEditor`: formulários de renda, que ficam
 * recolhidos depois que ela é informada.
 */
export default function Overview({ analysis, isForecast, incomeEditor }) {
  const { month, incomeCents, balanceCents, totalCents, status, forecast } =
    analysis;
  const hasIncome = incomeCents > 0;
  const short = balanceCents < 0;

  const parts = [
    { key: "mensal", label: "Fixos", cents: forecast.fixedCents },
    { key: "parcelado", label: "Parcelas", cents: forecast.installmentCents },
    { key: "avulso", label: "Avulsos", cents: forecast.oneOffCents },
  ];
  // Se os gastos passam da renda, a barra inteira é de gastos.
  const barCents = Math.max(incomeCents, totalCents);

  return (
    <section className="card overview">
      {hasIncome ? (
        <>
          <div className="overview-head">
            <div>
              <h1>
                {short ? "Vai faltar" : "Sobra"} em {formatMonthBR(month)}
              </h1>
              <strong className={`overview-value ${short ? "negative" : ""}`}>
                {formatBRL(Math.abs(balanceCents))}
              </strong>
            </div>
            <span className={`status-chip ${status.level}`}>
              {status.label}
            </span>
          </div>
          <p className="muted">{status.message}</p>

          <div className="flow-track" aria-hidden="true">
            {parts.map((p) => (
              <span
                key={p.key}
                className={`flow-seg recurrence-${p.key}`}
                style={{ width: `${(p.cents * 100) / barCents}%` }}
              />
            ))}
          </div>
          <dl className="flow-list">
            <div>
              <dt>Renda</dt>
              <dd>{formatBRL(incomeCents)}</dd>
            </div>
            {parts.map((p) => (
              <div key={p.key}>
                <dt>
                  <span
                    className={`flow-dot recurrence-${p.key}`}
                    aria-hidden="true"
                  />
                  {p.label}
                </dt>
                <dd>{formatBRL(p.cents)}</dd>
              </div>
            ))}
          </dl>
          {isForecast && (
            <p className="muted small">
              Previsão com os fixos, as parcelas e o que já está na fatura do
              cartão. Novas compras diminuem a sobra.
            </p>
          )}
        </>
      ) : (
        <>
          <h1>Vamos começar pela sua renda</h1>
          <p className="muted">{status.message}</p>
        </>
      )}

      <details className="disclosure more" open={!hasIncome}>
        <summary className="btn ghost small">
          {hasIncome ? "Editar renda" : "Informar renda"}
        </summary>
        {incomeEditor}
      </details>
    </section>
  );
}

import BudgetSplit from "@/components/BudgetSplit.js";
import { formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";

/** Quantas sugestões aparecem sem precisar abrir. */
const SHOWN_SUGGESTIONS = 2;

/** Compara os gastos do mês com a divisão da renda e sugere o que fazer. */
export default function BudgetPlan({ analysis }) {
  const { incomeCents, targets, percents, byCategory, suggestions } = analysis;
  if (incomeCents <= 0) {
    return (
      <section className="card">
        <h2>Para onde vai sua renda</h2>
        <p className="muted">
          Informe sua renda no Resumo para comparar com seus gastos.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>Para onde vai sua renda</h2>
      <p className="muted">
        Em {formatMonthBR(analysis.month)}, comparado à sua divisão da renda.
      </p>
      <div className="bars">
        <Bar
          label="Necessidades"
          percent={percents.necessidade}
          target={targets.necessidade}
          max
        />
        <Bar
          label="Desejos"
          percent={percents.desejo}
          target={targets.desejo}
          max
        />
        <Bar
          label="Sobra para guardar"
          percent={percents.poupanca}
          target={targets.poupanca}
        />
      </div>

      <Suggestions items={suggestions.slice(0, SHOWN_SUGGESTIONS)} />
      <div className="disclosures">
        {suggestions.length > SHOWN_SUGGESTIONS && (
          <details className="disclosure">
            <summary className="btn ghost small">
              Mais sugestões ({suggestions.length - SHOWN_SUGGESTIONS})
            </summary>
            <Suggestions items={suggestions.slice(SHOWN_SUGGESTIONS)} />
          </details>
        )}
        {byCategory.length > 0 && (
          <details className="disclosure">
            <summary className="btn ghost small">Gastos por categoria</summary>
            <CategoryTable categories={byCategory} />
          </details>
        )}
        <details className="disclosure">
          <summary className="btn ghost small">Divisão da renda</summary>
          <BudgetSplit budget={targets} incomeCents={incomeCents} />
        </details>
      </div>
    </section>
  );
}

function Suggestions({ items }) {
  return (
    <ul className="suggestions">
      {items.map((s) => (
        <li key={s.title} className={`suggestion ${s.priority}`}>
          <strong>{s.title}</strong>
          <p>{s.detail}</p>
        </li>
      ))}
    </ul>
  );
}

function CategoryTable({ categories }) {
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th>Categoria</th>
            <th>Valor</th>
            <th>% da renda</th>
            <th>Referência</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((c) => (
            <tr key={c.key}>
              <td>{c.label}</td>
              <td>{formatBRL(c.amountCents)}</td>
              <td>{c.percent.toFixed(1).replace(".", ",")}%</td>
              <td className={c.excessCents > 0 ? "negative" : "muted"}>
                {c.excessCents > 0 ? "acima de" : "até"} {c.limitPercent}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Bar({ label, percent, target, max = false }) {
  const ok = max ? percent <= target : percent >= target;
  return (
    <div className="bar">
      <div className="bar-head">
        <span>{label}</span>
        <span>
          <strong className={ok ? "" : "negative"}>
            {percent.toFixed(0)}%
          </strong>{" "}
          <span className="muted">
            {max ? "de até" : "de no mínimo"} {target}%
          </span>
        </span>
      </div>
      <div className="bar-track">
        <div
          className={`bar-fill ${ok ? "ok" : "bad"}`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
        <div className="bar-target" style={{ left: `${target}%` }} />
      </div>
    </div>
  );
}

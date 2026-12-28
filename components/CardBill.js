import { formatDateBR, formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";
import Icon from "./Icon.js";

/** A fatura do cartão e o que sobra na conta depois dela. */
export default function CardBill({ bill }) {
  const { month, incomeCents, due, later, otherCents, leftCents } = bill;
  const hasDue = due.cents > 0;
  const main = hasDue ? due : later;
  const monthName = formatMonthBR(month).split(" ")[0];
  const percent = Math.round((due.cents * 100) / incomeCents);

  return (
    <section className="card card-bill">
      <div className="card-bill-main">
        <h2>
          <Icon name="card" />
          Fatura do cartão
        </h2>
        <strong
          className="card-bill-value"
          style={{ "--chars": formatBRL(main.cents).length }}
        >
          {formatBRL(main.cents)}
        </strong>
        <p className="muted">
          {hasDue ? (
            <>
              em compras já feitas, para pagar {when(due, monthName)}
              {incomeCents > 0 && `. É ${percent}% da renda de ${monthName}`}.
            </>
          ) : (
            <>
              em compras de {monthName} que só saem da conta{" "}
              {when(later, "outro mês")}.
            </>
          )}
        </p>
        {hasDue && later.cents > 0 && (
          <p className="muted small">
            Outros {formatBRL(later.cents)} comprados em {monthName} ficam para{" "}
            {later.dueOn ? formatDateBR(later.dueOn) : "outras faturas"}.
          </p>
        )}
      </div>

      {incomeCents > 0 && (
        <div className="card-bill-split">
          <h3>O que sai da conta em {monthName}</h3>
          <div className="total-bar" aria-hidden="true">
            {[
              [due.cents, "var(--negative)"],
              [otherCents, "var(--blue)"],
              [leftCents, "var(--positive)"],
            ].map(
              ([cents, color]) =>
                cents > 0 && (
                  <span
                    key={color}
                    style={{ flexGrow: cents, background: color }}
                  />
                ),
            )}
          </div>
          <ul className="total-parts">
            {hasDue && (
              <Part label="Fatura" color="var(--negative)" cents={due.cents} />
            )}
            <Part
              label="Outros gastos"
              color="var(--blue)"
              cents={otherCents}
            />
            <Part
              label={leftCents < 0 ? "Falta" : "Sobra na conta"}
              color={leftCents < 0 ? "var(--negative)" : "var(--positive)"}
              cents={Math.abs(leftCents)}
              highlight
            />
          </ul>
          <p className="muted small">
            Parcelas e assinaturas já estão em outros gastos. O app não vê o
            saldo do seu banco: a conta parte só da renda do mês.
          </p>
        </div>
      )}
    </section>
  );
}

const when = ({ dueOn }, month) =>
  dueOn ? `em ${formatDateBR(dueOn)}` : `em ${month}`;

function Part({ label, color, cents, highlight = false }) {
  return (
    <li>
      <span className="muted small">
        <span
          className="dot"
          style={{ background: color }}
          aria-hidden="true"
        />
        {label}
      </span>
      <strong style={highlight ? { color } : undefined}>
        {formatBRL(cents)}
      </strong>
    </li>
  );
}

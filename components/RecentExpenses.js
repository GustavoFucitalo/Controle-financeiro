import Link from "next/link";
import { CATEGORIES } from "@/models/categories.js";
import { formatDateBR, shiftDay } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";
import Icon, { CategoryIcon } from "./Icon.js";

const SHOWN = 4;

function dayText(day, today) {
  if (day === today) return "Hoje";
  if (day === shiftDay(today, -1)) return "Ontem";
  return formatDateBR(day);
}

/** Os últimos gastos feitos até hoje. `expenses`: os ativos. */
export default function RecentExpenses({ expenses, today }) {
  const recent = expenses
    .filter((e) => e.spent_on <= today)
    .sort((a, b) => b.spent_on.localeCompare(a.spent_on))
    .slice(0, SHOWN);

  return (
    <section className="card">
      <div className="card-head">
        <h2>
          <Icon name="clock" />
          Transações recentes
        </h2>
        <Link className="more-link" href="/painel/transacoes">
          Ver todas →
        </Link>
      </div>
      {recent.length === 0 && (
        <p className="muted">Seus gastos aparecem aqui quando você lançar.</p>
      )}
      <ul className="recent-list">
        {recent.map((e) => (
          <li key={e.id}>
            <CategoryIcon category={e.category} />
            <span className="recent-name">
              {e.description}
              <span className="muted small">
                {dayText(e.spent_on, today)} ·{" "}
                {CATEGORIES[e.category]?.label ?? e.category}
              </span>
            </span>
            <span className="recent-amount">− {formatBRL(e.amount_cents)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

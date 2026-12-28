import AppShell from "@/components/AppShell.js";
import ExpenseForm from "@/components/ExpenseForm.js";
import ExpenseGroup from "@/components/ExpenseGroup.js";
import ExpenseList from "@/components/ExpenseList.js";
import ExtraIncomes from "@/components/ExtraIncomes.js";
import IncomeForm from "@/components/IncomeForm.js";
import StatementImport from "@/components/StatementImport.js";
import TotalCard from "@/components/TotalCard.js";
import { formatMonthBR, monthOf } from "@/models/dates.js";
import { centsToInput, formatBRL } from "@/models/money.js";
import { loadPanel } from "../load.js";

export const metadata = { title: "Transações" };

export default async function TransacoesPage({ searchParams }) {
  const panel = await loadPanel(searchParams);
  const { analysis, today, currentMonth, active, extraIncomes } = panel;
  const { month, expenses, incomeCents } = analysis;
  const baseCents = panel.user.monthly_income_cents;

  const byAmount = (a, b) => b.amount_cents - a.amount_cents;
  const of = (recurrence) =>
    expenses.filter((e) => e.recurrence === recurrence);
  const fixed = of("mensal").sort(byAmount);
  const installments = of("parcelado").sort(byAmount);
  const oneOff = of("avulso").sort(
    (a, b) => b.spent_on.localeCompare(a.spent_on) || byAmount(a, b),
  );
  // Parcelados que ainda vão começar, do mais próximo ao último.
  const upcoming =
    month < currentMonth
      ? []
      : active
          .filter(
            (e) => e.recurrence === "parcelado" && monthOf(e.spent_on) > month,
          )
          .sort((a, b) => a.spent_on.localeCompare(b.spent_on));

  return (
    <AppShell
      title="Transações"
      subtitle="O que entra e o que sai em cada mês."
      panel={panel}
      className="wide-side"
    >
      <div className="totals">
        <TotalCard
          tone="green with-action"
          icon="up"
          title="Receitas"
          sign="+"
          cents={incomeCents}
          parts={[
            { label: "Renda fixa", cents: baseCents, color: "var(--positive)" },
            {
              label: "Temporárias",
              cents: incomeCents - baseCents,
              color: "var(--income-extra)",
            },
          ]}
        >
          {incomeCents <= 0 && (
            <p className="muted">Informe sua renda para ver quanto sobra.</p>
          )}
          <details className="disclosure" open={incomeCents <= 0}>
            <summary className="btn ghost small">Editar renda</summary>
            <IncomeForm
              initialValue={baseCents ? centsToInput(baseCents) : ""}
            />
            <ExtraIncomes
              extraIncomes={extraIncomes}
              defaultMonth={currentMonth}
            />
          </details>
        </TotalCard>
        <TotalCard
          tone="red"
          icon="down"
          title="Despesas"
          sign="−"
          cents={analysis.totalCents}
          parts={[
            { label: "Fixos", cents: sumCents(fixed), color: "var(--fixed)" },
            {
              label: "Parcelados",
              cents: sumCents(installments),
              color: "var(--installment)",
            },
            {
              label: "Avulsos",
              cents: sumCents(oneOff),
              color: "var(--one-off)",
            },
          ]}
        >
          {analysis.totalCents === 0 && (
            <p className="muted">Nenhum gasto em {formatMonthBR(month)}.</p>
          )}
        </TotalCard>
      </div>

      <section className="card">
        <h2>Lançamentos</h2>
        <div className="expense-actions">
          <details className="disclosure">
            <summary className="btn primary">Adicionar gasto</summary>
            {/* `key`: em um novo dia, a data do formulário volta a ser hoje. */}
            <ExpenseForm key={today} today={today} shownMonth={month} />
          </details>
          <StatementImport />
        </div>
        {month < currentMonth && (
          <p className="muted small">
            Mês encerrado: os fixos e parcelados aparecem com o valor da época.
            Para editá-los, volte ao mês atual.
          </p>
        )}

        <ExpenseGroup
          recurrence="mensal"
          title="Fixos"
          summary={`${formatBRL(sumCents(fixed))} por mês`}
        >
          <ExpenseList
            expenses={fixed}
            today={today}
            month={month}
            emptyText="Nenhum gasto fixo. Cadastre aluguel, contas e assinaturas como “Fixo (todo mês)”."
          />
        </ExpenseGroup>

        <ExpenseGroup
          recurrence="parcelado"
          title="Parcelados"
          summary={installmentSummary(installments, upcoming)}
        >
          <ExpenseList
            expenses={[...installments, ...upcoming]}
            today={today}
            month={month}
            emptyText="Nenhuma parcela neste mês. Cadastre compras parceladas e dívidas como “Parcelado”."
          />
        </ExpenseGroup>

        <ExpenseGroup
          recurrence="avulso"
          title="Avulsos"
          summary={formatBRL(sumCents(oneOff))}
        >
          <ExpenseList
            expenses={oneOff}
            today={today}
            month={month}
            emptyText={`Nenhum gasto avulso em ${formatMonthBR(month)}.`}
          />
        </ExpenseGroup>
      </section>
    </AppShell>
  );
}

/** Resumo do grupo de parcelados: os deste mês e os que ainda vão começar. */
function installmentSummary(current, upcoming) {
  const parts = [];
  if (current.length > 0 || upcoming.length === 0) {
    parts.push(`${formatBRL(sumCents(current))} por mês`);
  }
  if (upcoming.length > 0) {
    // `upcoming` vem em ordem de data. O total por mês só vale se todos
    // começarem juntos.
    const firstMonth = monthOf(upcoming[0].spent_on);
    const startTogether = monthOf(upcoming.at(-1).spent_on) === firstMonth;
    parts.push(
      startTogether
        ? `${formatBRL(sumCents(upcoming))} por mês a partir de ${formatMonthBR(firstMonth)}`
        : `${upcoming.length} a começar, o primeiro em ${formatMonthBR(firstMonth)}`,
    );
  }
  return parts.join(" · ");
}

const sumCents = (expenses) =>
  expenses.reduce((sum, e) => sum + e.amount_cents, 0);

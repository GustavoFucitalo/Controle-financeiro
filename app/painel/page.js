import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import BudgetPlan from "@/components/BudgetPlan.js";
import ExpenseForm from "@/components/ExpenseForm.js";
import ExpenseGroup from "@/components/ExpenseGroup.js";
import ExpenseList from "@/components/ExpenseList.js";
import ExtraIncomes from "@/components/ExtraIncomes.js";
import IncomeForm from "@/components/IncomeForm.js";
import Investments, { InvestmentsLoading } from "@/components/Investments.js";
import Overview from "@/components/Overview.js";
import PanelTabs, { PANEL_TABS } from "@/components/PanelTabs.js";
import Projection from "@/components/Projection.js";
import StatementImport from "@/components/StatementImport.js";
import SpendingTrend from "@/components/SpendingTrend.js";
import Topbar from "@/components/Topbar.js";
import { analyzeFinances, pickDiagnosis } from "@/models/analysis.js";
import { getCurrentUser } from "@/models/authentication.js";
import { budgetFromUser } from "@/models/budget.js";
import expense from "@/models/expense.js";
import extraIncome from "@/models/extra-income.js";
import { forecastMonth } from "@/models/forecast.js";
import {
  formatMonthBR,
  isValidMonth,
  monthOf,
  shiftMonth,
  toLocalISODate,
} from "@/models/dates.js";
import { centsToInput, formatBRL } from "@/models/money.js";
import { incomeInMonth, projectMonths } from "@/models/projection.js";
import { buildSpendingTrends } from "@/models/trend.js";

export const metadata = { title: "Painel" };

export default async function PainelPage({ searchParams }) {
  const user = await getCurrentUser();
  // O parâmetro faz o proxy apagar o cookie inválido (evita loop /login ↔ /painel).
  if (!user) redirect("/login?sessao=expirada");

  // `?mes=AAAA-MM` só escolhe de qual mês a lista mostra os gastos avulsos. Vai
  // até o próximo mês, por causa da fatura do cartão que ainda vai vencer.
  const today = toLocalISODate();
  const currentMonth = monthOf(today);
  const nextMonth = shiftMonth(currentMonth, 1);
  const { mes, aba } = await searchParams;
  const tab = PANEL_TABS.some(({ key }) => key === aba) ? aba : "resumo";
  const chosenMonth = isValidMonth(mes) && mes <= nextMonth ? mes : null;

  const [
    expenses,
    nextMonthExpenses,
    pastExpenses,
    upcoming,
    history,
    activeExpenses,
    extraIncomes,
  ] = await Promise.all([
    expense.listByUser(user.id, { month: currentMonth }),
    expense.listByUser(user.id, { month: nextMonth }),
    chosenMonth && chosenMonth < currentMonth
      ? expense.listByUser(user.id, { month: chosenMonth })
      : null,
    expense.listUpcomingByUser(user.id),
    expense.listHistoryByUser(user.id),
    expense.listActiveByUser(user.id),
    extraIncome.listByUser(user.id),
  ]);

  const targets = budgetFromUser(user);
  const baseCents = user.monthly_income_cents;
  const analyzeMonth = (month, monthExpenses) => {
    const incomeCents = incomeInMonth({ baseCents, extraIncomes, month });
    return {
      month,
      forecast: forecastMonth({ incomeCents, expenses: monthExpenses }),
      ...analyzeFinances({ incomeCents, expenses: monthExpenses, targets }),
    };
  };
  // Um único mês vale para o resumo, o orçamento e os investimentos.
  const analysis = pickDiagnosis(
    analyzeMonth(currentMonth, expenses),
    analyzeMonth(nextMonth, nextMonthExpenses),
  );
  const projection = projectMonths({
    baseCents,
    extraIncomes,
    expenses: activeExpenses,
    currentMonth,
  });

  // Sem mês escolhido, os avulsos são os do mês do resumo.
  const shownMonth = chosenMonth ?? analysis.month;
  const shownExpenses =
    pastExpenses ?? (shownMonth === nextMonth ? nextMonthExpenses : expenses);
  const fixedExpenses = expenses.filter((e) => e.recurrence === "mensal");
  const installmentExpenses = expenses.filter(
    (e) => e.recurrence === "parcelado",
  );
  const oneOffExpenses = shownExpenses.filter((e) => e.recurrence === "avulso");
  const monthHref = (month) => `/painel?aba=gastos&mes=${month}`;

  return (
    <div className="app">
      <Topbar user={user} />

      <PanelTabs current={tab} />

      <main className="dashboard">
        {tab === "resumo" && (
          <>
            <Overview
              analysis={analysis}
              isForecast={analysis.month === nextMonth}
              incomeEditor={
                <>
                  <IncomeForm
                    initialValue={baseCents ? centsToInput(baseCents) : ""}
                  />
                  <ExtraIncomes
                    extraIncomes={extraIncomes}
                    defaultMonth={currentMonth}
                  />
                </>
              }
            />

            <Projection projection={projection} />

            <SpendingTrend trends={buildSpendingTrends(history)} />
          </>
        )}

        {tab === "gastos" && (
          <section className="card">
            <h2>Seus gastos</h2>
            <div className="expense-actions">
              <details className="disclosure">
                <summary className="btn primary">Adicionar gasto</summary>
                <ExpenseForm today={today} shownMonth={shownMonth} />
              </details>
              <StatementImport />
            </div>

            <ExpenseGroup
              recurrence="mensal"
              title="Fixos"
              summary={`${formatBRL(sumCents(fixedExpenses))} por mês`}
            >
              <ExpenseList
                expenses={fixedExpenses}
                today={today}
                emptyText="Nenhum gasto fixo ainda. Cadastre aluguel, contas e assinaturas como “Fixo (todo mês)”."
              />
            </ExpenseGroup>

            <ExpenseGroup
              recurrence="parcelado"
              title="Parcelados"
              summary={installmentSummary(installmentExpenses, upcoming)}
            >
              <ExpenseList
                expenses={[...installmentExpenses, ...upcoming]}
                today={today}
                emptyText="Nenhuma parcela neste mês. Cadastre compras parceladas e dívidas como “Parcelado”."
              />
            </ExpenseGroup>

            <ExpenseGroup
              recurrence="avulso"
              title="Avulsos"
              summary={formatBRL(sumCents(oneOffExpenses))}
              controls={
                <nav className="month-nav" aria-label="Mês dos gastos avulsos">
                  <Link
                    className="btn ghost small"
                    href={monthHref(shiftMonth(shownMonth, -1))}
                    scroll={false}
                    aria-label="Mês anterior"
                  >
                    ‹
                  </Link>
                  <span className="month-name">
                    {formatMonthBR(shownMonth)}
                  </span>
                  {shownMonth < nextMonth ? (
                    <Link
                      className="btn ghost small"
                      href={monthHref(shiftMonth(shownMonth, 1))}
                      scroll={false}
                      aria-label="Próximo mês"
                    >
                      ›
                    </Link>
                  ) : (
                    <span
                      className="btn ghost small disabled"
                      aria-hidden="true"
                    >
                      ›
                    </span>
                  )}
                </nav>
              }
            >
              <ExpenseList
                expenses={oneOffExpenses}
                today={today}
                emptyText={`Nenhum gasto avulso em ${formatMonthBR(shownMonth)}.`}
              />
            </ExpenseGroup>
          </section>
        )}

        {tab === "planejar" && (
          <>
            <BudgetPlan analysis={analysis} />

            <section className="card">
              <h2>Guardar e investir</h2>
              <p className="muted">
                Opções de baixo risco, com as taxas de hoje e uma simulação de
                12 meses.
              </p>
              <details className="disclosure more">
                <summary className="btn ghost">Ver taxas e sugestões</summary>
                {/* As taxas vêm de outro serviço: o resto da página não espera. */}
                <Suspense fallback={<InvestmentsLoading />}>
                  <Investments
                    analysis={analysis}
                    monthLabel={formatMonthBR(analysis.month)}
                  />
                </Suspense>
              </details>
            </section>
          </>
        )}
      </main>
    </div>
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

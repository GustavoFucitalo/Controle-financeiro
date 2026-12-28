import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import BudgetSplit from "@/components/BudgetSplit.js";
import ExpenseForm from "@/components/ExpenseForm.js";
import ExpenseGroup from "@/components/ExpenseGroup.js";
import ExpenseList from "@/components/ExpenseList.js";
import ExtraIncomes from "@/components/ExtraIncomes.js";
import IncomeForm from "@/components/IncomeForm.js";
import Investments, { InvestmentsLoading } from "@/components/Investments.js";
import MobileDisclosure from "@/components/MobileDisclosure.js";
import Projection from "@/components/Projection.js";
import StatementImport from "@/components/StatementImport.js";
import SpendingTrend from "@/components/SpendingTrend.js";
import Topbar from "@/components/Topbar.js";
import { analyzeFinances, pickDiagnosis } from "@/models/analysis.js";
import { getCurrentUser } from "@/models/authentication.js";
import { budgetFromUser, formatBudget } from "@/models/budget.js";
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

  // O resumo é sempre do mês atual; `?mes=AAAA-MM` só escolhe de qual mês a
  // lista mostra os gastos avulsos. Vai até o próximo mês, por causa da fatura
  // do cartão que ainda vai vencer.
  const today = toLocalISODate();
  const currentMonth = monthOf(today);
  const nextMonth = shiftMonth(currentMonth, 1);
  const { mes } = await searchParams;
  const shownMonth = isValidMonth(mes) && mes <= nextMonth ? mes : currentMonth;

  const [
    expenses,
    shownExpenses,
    nextMonthExpenses,
    upcoming,
    history,
    activeExpenses,
    extraIncomes,
  ] = await Promise.all([
    expense.listByUser(user.id, { month: currentMonth }),
    shownMonth === currentMonth
      ? null
      : expense.listByUser(user.id, { month: shownMonth }),
    expense.listByUser(user.id, { month: nextMonth }),
    expense.listUpcomingByUser(user.id),
    expense.listHistoryByUser(user.id),
    expense.listActiveByUser(user.id),
    extraIncome.listByUser(user.id),
  ]);
  const fixedExpenses = expenses.filter((e) => e.recurrence === "mensal");
  const installmentExpenses = expenses.filter(
    (e) => e.recurrence === "parcelado",
  );
  const oneOffExpenses = (shownExpenses ?? expenses).filter(
    (e) => e.recurrence === "avulso",
  );
  const targets = budgetFromUser(user);
  const baseCents = user.monthly_income_cents;
  const incomeIn = (month) => incomeInMonth({ baseCents, extraIncomes, month });
  const analyzeMonth = (month, monthExpenses) => ({
    month,
    ...analyzeFinances({
      incomeCents: incomeIn(month),
      expenses: monthExpenses,
      targets,
    }),
  });
  const analysis = analyzeMonth(currentMonth, expenses);
  const diagnosis = pickDiagnosis(
    analysis,
    analyzeMonth(nextMonth, nextMonthExpenses),
  );
  const forecast = forecastMonth({
    incomeCents: incomeIn(nextMonth),
    expenses: nextMonthExpenses,
  });
  const projection = projectMonths({
    baseCents,
    extraIncomes,
    expenses: activeExpenses,
    currentMonth,
  });
  const trends = buildSpendingTrends(history);
  const monthHref = (month) =>
    month === currentMonth ? "/painel" : `/painel?mes=${month}`;

  return (
    <div className="app">
      <Topbar user={user} />

      <main className="dashboard">
        {/* Resumo */}
        <section className="summary">
          {forecast.totalCents > 0 && (
            <ForecastCard month={nextMonth} forecast={forecast} />
          )}
          <BudgetSplit budget={targets} incomeCents={analysis.incomeCents} />
          <SummaryCard
            label="Renda mensal"
            value={formatBRL(analysis.incomeCents)}
            hint={formatMonthBR(currentMonth)}
          />
          <SummaryCard
            label="Gastos do mês"
            value={formatBRL(analysis.totalCents)}
            hint={formatMonthBR(currentMonth)}
          />
          <SummaryCard
            label="Sobra no mês"
            value={formatBRL(analysis.balanceCents)}
            tone={analysis.balanceCents < 0 ? "negative" : "positive"}
            hint={formatMonthBR(currentMonth)}
          />
          {/* Renda: entre a divisão da renda e a saúde financeira */}
          <section className="card income-card">
            <h2>1. Sua renda</h2>
            <IncomeForm
              initialValue={
                user.monthly_income_cents
                  ? centsToInput(user.monthly_income_cents)
                  : ""
              }
            />
            <ExtraIncomes
              extraIncomes={extraIncomes}
              defaultMonth={currentMonth}
            />
          </section>
          <div className={`card status ${diagnosis.status.level}`}>
            <span className="label">Saúde financeira</span>
            <strong className="status-label">{diagnosis.status.label}</strong>
            <span className="muted small">
              {formatMonthBR(diagnosis.month)}
            </span>
            <p>{diagnosis.status.message}</p>
          </div>
        </section>

        {/* Projeção (largura total) */}
        <Projection projection={projection} />

        {/* Evolução dos gastos (largura total) */}
        <SpendingTrend trends={trends} />

        {/* Gastos */}
        <section className="card">
          <div className="section-head">
            <h2>2. Seus gastos</h2>
            <span className="muted">
              {formatMonthBR(currentMonth)}: {formatBRL(analysis.totalCents)}
            </span>
          </div>
          <ExpenseForm today={today} shownMonth={shownMonth} />
          <StatementImport />

          <ExpenseGroup
            recurrence="mensal"
            title="Fixos (todo mês)"
            summary={`${countLabel(fixedExpenses.length)} · ${formatBRL(sumCents(fixedExpenses))}/mês`}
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
            summary={`${countLabel(oneOffExpenses.length)} · ${formatBRL(sumCents(oneOffExpenses))}`}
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
                <span className="month-name">{formatMonthBR(shownMonth)}</span>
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
                  <span className="btn ghost small disabled" aria-hidden="true">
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

        {/* Diagnóstico */}
        <section className="card">
          <h2>3. Diagnóstico do orçamento</h2>
          {diagnosis.incomeCents <= 0 ? (
            <p className="muted">Informe sua renda para ver o diagnóstico.</p>
          ) : (
            <>
              <p className="muted">
                Com base em {formatMonthBR(diagnosis.month)}. Referência{" "}
                {formatBudget(targets)}: até {targets.necessidade}% da renda em
                necessidades, até {targets.desejo}% em desejos e pelo menos{" "}
                {targets.poupanca}% guardados ou investidos.
              </p>
              <div className="bars">
                <Bar
                  label="Necessidades"
                  percent={diagnosis.percents.necessidade}
                  target={targets.necessidade}
                  max
                />
                <Bar
                  label="Desejos / estilo de vida"
                  percent={diagnosis.percents.desejo}
                  target={targets.desejo}
                  max
                />
                <Bar
                  label="Sobra para guardar/investir"
                  percent={diagnosis.percents.poupanca}
                  target={targets.poupanca}
                />
              </div>

              {diagnosis.byCategory.length > 0 && (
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
                      {diagnosis.byCategory.map((c) => (
                        <tr
                          key={c.key}
                          className={c.excessCents > 0 ? "over" : ""}
                        >
                          <td>{c.label}</td>
                          <td>{formatBRL(c.amountCents)}</td>
                          <td>{c.percent.toFixed(1)}%</td>
                          <td>
                            até {c.limitPercent}%
                            {c.excessCents > 0 ? " ⚠" : " ✓"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h3>O que você pode fazer</h3>
              {diagnosis.potentialSavingsCents > 0 && (
                <p className="highlight">
                  As categorias acima da referência somam{" "}
                  <strong>{formatBRL(diagnosis.potentialSavingsCents)}</strong>{" "}
                  por mês a mais que o recomendado. Nem tudo dá para mudar, e
                  está tudo bem: escolha os ajustes que fazem sentido para a sua
                  realidade.
                </p>
              )}
              <ul className="suggestions">
                {diagnosis.suggestions.map((s, i) => (
                  <li key={i} className={`suggestion ${s.priority}`}>
                    <strong>{s.title}</strong>
                    <p>{s.detail}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Investimentos */}
        <section className="card">
          <h2>4. Guardar e investir com segurança</h2>

          <MobileDisclosure label="taxas e sugestões">
            {/* As taxas vêm de outro serviço: o resto da página não espera. */}
            <Suspense fallback={<InvestmentsLoading />}>
              <Investments
                analysis={diagnosis}
                monthLabel={formatMonthBR(diagnosis.month)}
              />
            </Suspense>
          </MobileDisclosure>
        </section>
      </main>
    </div>
  );
}

function SummaryCard({ label, value, tone = "", hint }) {
  return (
    <div className="card summary-card">
      <span className="label">{label}</span>
      <strong className={`value ${tone}`}>{value}</strong>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

/** O que já está comprometido no próximo mês. */
function ForecastCard({ month, forecast }) {
  const {
    fixedCents,
    installmentCents,
    oneOffCents,
    totalCents,
    balanceCents,
  } = forecast;
  return (
    <section className="card forecast-card">
      <div className="section-head">
        <h2>Previsão para {formatMonthBR(month)}</h2>
        <span className="muted small">
          {oneOffCents > 0
            ? "Dos avulsos, só os que já estão na fatura do cartão"
            : "Sem contar os avulsos, que ainda não aconteceram"}
        </span>
      </div>
      <div className="forecast-items">
        <ForecastItem
          label="Fixos"
          cents={fixedCents}
          tone="recurrence-mensal"
        />
        <ForecastItem
          label="Parcelas"
          cents={installmentCents}
          tone="recurrence-parcelado"
        />
        {oneOffCents > 0 && (
          <ForecastItem
            label="Avulsos"
            cents={oneOffCents}
            tone="recurrence-avulso"
          />
        )}
        <ForecastItem label="Já comprometido" cents={totalCents} />
        {balanceCents != null && (
          <ForecastItem
            label="Sobra prevista"
            cents={balanceCents}
            tone={balanceCents < 0 ? "negative" : "positive"}
          />
        )}
      </div>
    </section>
  );
}

function ForecastItem({ label, cents, tone = "" }) {
  return (
    <div className={`forecast-item ${tone}`}>
      <span className="label">{label}</span>
      <strong className="value">{formatBRL(cents)}</strong>
    </div>
  );
}

/** Resumo do grupo de parcelados: os deste mês e os que ainda vão começar. */
function installmentSummary(current, upcoming) {
  const parts = [];
  if (current.length > 0 || upcoming.length === 0) {
    parts.push(
      countLabel(current.length),
      `${formatBRL(sumCents(current))}/mês`,
    );
  }
  if (upcoming.length > 0) {
    // `upcoming` vem em ordem de data. O total por mês só vale se todos
    // começarem juntos.
    const firstMonth = monthOf(upcoming[0].spent_on);
    const startTogether = monthOf(upcoming.at(-1).spent_on) === firstMonth;
    parts.push(
      `${upcoming.length} a começar`,
      startTogether
        ? `${formatBRL(sumCents(upcoming))}/mês a partir de ${formatMonthBR(firstMonth)}`
        : `o primeiro em ${formatMonthBR(firstMonth)}`,
    );
  }
  return parts.join(" · ");
}

const sumCents = (expenses) =>
  expenses.reduce((sum, e) => sum + e.amount_cents, 0);

const countLabel = (n) => `${n} ${n === 1 ? "gasto" : "gastos"}`;

function Bar({ label, percent, target, max = false }) {
  const ok = max ? percent <= target : percent >= target;
  return (
    <div className="bar">
      <div className="bar-head">
        <span>{label}</span>
        <span className={ok ? "positive" : "negative"}>
          {percent.toFixed(0)}%{" "}
          <span className="muted">
            (meta: {max ? "até" : "no mínimo"} {target}%)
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

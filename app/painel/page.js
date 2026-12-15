import { redirect } from "next/navigation";
import BudgetSplit from "@/components/BudgetSplit.js";
import ExpenseForm from "@/components/ExpenseForm.js";
import ExpenseList from "@/components/ExpenseList.js";
import IncomeForm from "@/components/IncomeForm.js";
import LogoutButton from "@/components/LogoutButton.js";
import SpendingTrend from "@/components/SpendingTrend.js";
import { analyzeFinances } from "@/models/analysis.js";
import { getCurrentUser } from "@/models/authentication.js";
import { budgetFromUser, formatBudget } from "@/models/budget.js";
import expense from "@/models/expense.js";
import { buildInvestmentPlan } from "@/models/investments.js";
import { getMarketRates } from "@/models/market.js";
import { toLocalISODate } from "@/models/dates.js";
import { centsToInput, formatBRL } from "@/models/money.js";
import { buildSpendingTrends } from "@/models/trend.js";

export const metadata = { title: "Painel" };

export default async function PainelPage() {
  const user = await getCurrentUser();
  // O parâmetro faz o proxy apagar o cookie inválido (evita loop /login ↔ /painel).
  if (!user) redirect("/login?sessao=expirada");

  const [expenses, history, rates] = await Promise.all([
    expense.listByUser(user.id),
    expense.listHistoryByUser(user.id),
    getMarketRates(),
  ]);
  const targets = budgetFromUser(user);
  const analysis = analyzeFinances({
    incomeCents: user.monthly_income_cents,
    expenses,
    targets,
  });
  const plan = buildInvestmentPlan({ analysis, rates });
  const trends = buildSpendingTrends(history);
  const today = toLocalISODate();
  const firstName = user.name.split(" ")[0];

  return (
    <div className="app">
      <header className="topbar">
        <span className="logo">💰 Controle Financeiro</span>
        <div className="topbar-right">
          <span className="muted">Olá, {firstName}</span>
          <LogoutButton />
        </div>
      </header>

      <main className="dashboard">
        {/* Resumo */}
        <section className="summary">
          <BudgetSplit budget={targets} incomeCents={analysis.incomeCents} />
          <SummaryCard
            label="Renda mensal"
            value={formatBRL(analysis.incomeCents)}
          />
          <SummaryCard
            label="Total de gastos"
            value={formatBRL(analysis.totalCents)}
          />
          <SummaryCard
            label="Sobra no mês"
            value={formatBRL(analysis.balanceCents)}
            tone={analysis.balanceCents < 0 ? "negative" : "positive"}
          />
          {/* Renda: entre a divisão da renda e a saúde financeira */}
          <section className="card income-card">
            <h2>1. Seu salário</h2>
            <IncomeForm
              initialValue={
                user.monthly_income_cents
                  ? centsToInput(user.monthly_income_cents)
                  : ""
              }
            />
          </section>
          <div className={`card status ${analysis.status.level}`}>
            <span className="label">Saúde financeira</span>
            <strong className="status-label">{analysis.status.label}</strong>
            <p>{analysis.status.message}</p>
          </div>
        </section>

        {/* Evolução dos gastos (largura total) */}
        <SpendingTrend trends={trends} />

        {/* Gastos */}
        <section className="card">
          <div className="section-head">
            <h2>2. Seus gastos mensais</h2>
            <span className="muted">
              {expenses.length} {expenses.length === 1 ? "gasto" : "gastos"} ·{" "}
              {formatBRL(analysis.totalCents)}
            </span>
          </div>
          <ExpenseForm today={today} />
          <ExpenseList expenses={expenses} today={today} />
        </section>

        {/* Diagnóstico */}
        <section className="card">
          <h2>3. Diagnóstico do orçamento</h2>
          {analysis.incomeCents <= 0 ? (
            <p className="muted">Informe seu salário para ver o diagnóstico.</p>
          ) : (
            <>
              <p className="muted">
                Referência {formatBudget(targets)}: até {targets.necessidade}%
                da renda em necessidades, até {targets.desejo}% em desejos e
                pelo menos {targets.poupanca}% guardados ou investidos.
              </p>
              <div className="bars">
                <Bar
                  label="Necessidades"
                  percent={analysis.percents.necessidade}
                  target={targets.necessidade}
                  max
                />
                <Bar
                  label="Desejos / estilo de vida"
                  percent={analysis.percents.desejo}
                  target={targets.desejo}
                  max
                />
                <Bar
                  label="Sobra para guardar/investir"
                  percent={analysis.percents.poupanca}
                  target={targets.poupanca}
                />
              </div>

              {analysis.byCategory.length > 0 && (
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
                      {analysis.byCategory.map((c) => (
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
              {analysis.potentialSavingsCents > 0 && (
                <p className="highlight">
                  As categorias acima da referência somam{" "}
                  <strong>{formatBRL(analysis.potentialSavingsCents)}</strong>{" "}
                  por mês a mais que o recomendado. Nem tudo dá para mudar, e
                  está tudo bem: escolha os ajustes que fazem sentido para a sua
                  realidade.
                </p>
              )}
              <ul className="suggestions">
                {analysis.suggestions.map((s, i) => (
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

          <div className="rates">
            {["selic", "cdi", "ipca12m", "poupanca"].map((key) =>
              rates[key]?.value != null ? (
                <div key={key} className="rate">
                  <span className="label">{rates[key].label}</span>
                  <strong>
                    {rates[key].value.toLocaleString("pt-BR", {
                      maximumFractionDigits: 2,
                    })}
                    % a.a.
                  </strong>
                  <span className="muted small">em {rates[key].date}</span>
                </div>
              ) : null,
            )}
          </div>
          {!plan.ratesAvailable && (
            <p className="warning">
              Não foi possível consultar as taxas do Banco Central agora. As
              sugestões abaixo continuam válidas; as simulações aparecem assim
              que as taxas voltarem.
            </p>
          )}

          <ol className="steps">
            {plan.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          {analysis.emergency.monthsToReach && (
            <p className="muted">
              Guardando toda a sobra atual ({formatBRL(analysis.balanceCents)}
              /mês), sua reserva fica pronta em cerca de{" "}
              <strong>{analysis.emergency.monthsToReach} meses</strong>.
            </p>
          )}

          <div className="products">
            {plan.products.map((p) => (
              <article key={p.key} className="product">
                <header>
                  <strong>{p.name}</strong>
                  <span className="tag">{p.goal}</span>
                </header>
                <p className="rate-label">{p.rateLabel}</p>
                <dl>
                  <dt>Risco</dt>
                  <dd>{p.risk}</dd>
                  <dt>Garantia</dt>
                  <dd>{p.guarantee}</dd>
                  <dt>Liquidez</dt>
                  <dd>{p.liquidity}</dd>
                </dl>
                <p className="muted small">{p.note}</p>
                {p.link && (
                  <a
                    href={p.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="small"
                  >
                    Saiba mais ↗
                  </a>
                )}
              </article>
            ))}
          </div>

          {plan.simulations.length > 0 && (
            <>
              <h3>
                Simulação: investindo {formatBRL(plan.monthlyCents)} por mês
                durante 12 meses
              </h3>
              <div className="table-scroll">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Aplicação</th>
                      <th>Total investido</th>
                      <th>Valor líquido*</th>
                      <th>Rendimento líquido</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.simulations.map((s) => (
                      <tr key={s.key}>
                        <td>{s.name}</td>
                        <td>{formatBRL(s.investedCents)}</td>
                        <td>{formatBRL(s.netCents)}</td>
                        <td className="positive">
                          + {formatBRL(s.netGainCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted small">
                * Estimativa com as taxas atuais mantidas constantes, já
                descontado o IR regressivo (exceto LCI/LCA e poupança, isentas).
                Rentabilidade passada não garante rentabilidade futura.
              </p>
            </>
          )}

          <p className="disclaimer">
            Conteúdo educativo, não é recomendação individual de investimento.
            Antes de investir, confira as condições na sua corretora ou banco e,
            se precisar, procure um profissional certificado. Fonte das taxas:{" "}
            {rates.source}.
          </p>
        </section>
      </main>
    </div>
  );
}

function SummaryCard({ label, value, tone = "" }) {
  return (
    <div className="card summary-card">
      <span className="label">{label}</span>
      <strong className={`value ${tone}`}>{value}</strong>
    </div>
  );
}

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

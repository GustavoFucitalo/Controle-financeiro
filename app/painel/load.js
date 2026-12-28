import { redirect } from "next/navigation";
import { analyzeFinances, pickDiagnosis } from "@/models/analysis.js";
import { getCurrentUser } from "@/models/authentication.js";
import { budgetFromUser } from "@/models/budget.js";
import { monthOf, shiftMonth, toLocalISODate } from "@/models/dates.js";
import expense from "@/models/expense.js";
import extraIncome from "@/models/extra-income.js";
import goal from "@/models/goal.js";
import {
  buildAlerts,
  expensesOfMonth,
  monthOptions,
} from "@/models/monthly.js";
import { incomeInMonth, projectMonths } from "@/models/projection.js";

/**
 * Dados das páginas do painel. `?mes=AAAA-MM` escolhe o mês; sem ele, vale o
 * do diagnóstico: o próximo, se a fatura do cartão já pesa nele, ou o atual.
 */
export async function loadPanel(searchParams) {
  const user = await getCurrentUser();
  // O parâmetro faz o proxy apagar o cookie inválido (evita loop /login ↔ /painel).
  if (!user) redirect("/login?sessao=expirada");

  const [{ mes }, active, history, extraIncomes, goals] = await Promise.all([
    searchParams,
    expense.listActiveByUser(user.id),
    expense.listForExport(user.id),
    extraIncome.listByUser(user.id),
    goal.listByUser(user.id),
  ]);

  const today = toLocalISODate();
  const currentMonth = monthOf(today);
  const targets = budgetFromUser(user);
  const baseCents = user.monthly_income_cents;

  const analyzeMonth = (month) => {
    const expenses = expensesOfMonth({ active, history, month, currentMonth });
    const incomeCents = incomeInMonth({ baseCents, extraIncomes, month });
    return {
      month,
      expenses,
      ...analyzeFinances({ incomeCents, expenses, targets }),
    };
  };

  const months = monthOptions(history, currentMonth);
  const current = analyzeMonth(currentMonth);
  const analysis = months.includes(mes)
    ? analyzeMonth(mes)
    : pickDiagnosis(current, analyzeMonth(shiftMonth(currentMonth, 1)));
  const projection = projectMonths({
    baseCents,
    extraIncomes,
    expenses: active,
    currentMonth,
  });

  return {
    user,
    today,
    currentMonth,
    months,
    analysis,
    previous: analyzeMonth(shiftMonth(analysis.month, -1)),
    /** O mês atual e os próximos 12: renda, gastos e sobra. */
    series: [current, ...projection.months].map((m) => ({
      month: m.month,
      incomeCents: m.incomeCents,
      totalCents: m.totalCents,
      balanceCents: m.balanceCents,
    })),
    projection,
    active,
    history,
    extraIncomes,
    goals,
    alerts: buildAlerts({ analysis, projection }),
  };
}

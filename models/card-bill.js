/**
 * A fatura do cartão e o dinheiro do mês. O gasto conta no mês da compra, mas só
 * sai da conta quando a fatura vence. Sem dependências de servidor nem de banco.
 */
import { monthOf } from "./dates.js";
import { countsInMonth } from "./projection.js";

const sum = (expenses) => expenses.reduce((t, e) => t + e.amount_cents, 0);

/** O vencimento, se for o mesmo para todos, ou null. */
function sharedDueOn(expenses) {
  const days = new Set(expenses.map((e) => e.card_due_on));
  return days.size === 1 ? [...days][0] : null;
}

/**
 * `expenses`: gastos ativos; `analysis`: a análise do mês. Devolve null se nada
 * do cartão mexe com o mês. Parcelas e fixos já contam no mês em que são pagos.
 * - `due`: compras à vista na fatura que vence neste mês;
 * - `later`: compras deste mês que só vencem em outro;
 * - `otherCents`: o resto que sai da conta no mês;
 * - `leftCents`: o que sobra da renda depois de pagar tudo isso.
 */
export function buildCardBill({ expenses, analysis }) {
  const { month, incomeCents, totalCents } = analysis;
  const onCard = expenses.filter(
    (e) => e.recurrence === "avulso" && e.card_due_on,
  );
  const due = onCard.filter((e) => monthOf(e.card_due_on) === month);
  const later = onCard.filter(
    (e) => countsInMonth(e, month) && monthOf(e.card_due_on) > month,
  );
  if (due.length === 0 && later.length === 0) return null;

  const dueCents = sum(due);
  const laterCents = sum(later);
  // Do total do mês saem as compras que estão na fatura, deste mês ou de outro.
  const otherCents =
    totalCents - laterCents - sum(due.filter((e) => countsInMonth(e, month)));
  return {
    month,
    incomeCents,
    due: { cents: dueCents, dueOn: sharedDueOn(due) },
    later: { cents: laterCents, dueOn: sharedDueOn(later) },
    otherCents,
    leftCents: incomeCents - dueCents - otherCents,
  };
}

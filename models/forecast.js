/**
 * Previsão de um mês que ainda não chegou: o que já está comprometido com
 * gastos fixos, parcelas e avulsos já lançados na fatura do cartão. `expenses`
 * são os gastos que valem naquele mês (ver `expense.listByUser`).
 */
export function forecastMonth({ incomeCents, expenses }) {
  const sumOf = (recurrence) =>
    expenses
      .filter((e) => e.recurrence === recurrence)
      .reduce((sum, e) => sum + e.amount_cents, 0);

  const fixedCents = sumOf("mensal");
  const installmentCents = sumOf("parcelado");
  const oneOffCents = sumOf("avulso");
  const totalCents = fixedCents + installmentCents + oneOffCents;

  return {
    fixedCents,
    installmentCents,
    oneOffCents,
    totalCents,
    // Sem renda informada não há sobra para prever.
    balanceCents: incomeCents > 0 ? incomeCents - totalCents : null,
  };
}

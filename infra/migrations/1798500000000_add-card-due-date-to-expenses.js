/**
 * `card_due_on`: vencimento da fatura em que um avulso do cartão é pago. Só
 * informa quando o dinheiro sai da conta: o mês em que o gasto conta não muda.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.addColumns("expenses", { card_due_on: { type: "date" } });
  pgm.sql(
    "UPDATE expenses SET card_due_on = billed_on WHERE billed_on IS NOT NULL",
  );
  pgm.addConstraint("expenses", "expenses_card_due_on_check", {
    check: "card_due_on IS NULL OR recurrence = 'avulso'",
  });
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  pgm.dropConstraint("expenses", "expenses_card_due_on_check");
  pgm.dropColumns("expenses", ["card_due_on"]);
};

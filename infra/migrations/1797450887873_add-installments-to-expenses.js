/**
 * Gastos parcelados: o mesmo valor se repete por um número certo de meses
 * (`installments`), a partir do mês da primeira parcela (`spent_on`).
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.addColumns("expenses", { installments: { type: "smallint" } });
  pgm.dropConstraint("expenses", "expenses_recurrence_check");
  pgm.addConstraint("expenses", "expenses_recurrence_check", {
    check: "recurrence IN ('mensal', 'parcelado', 'avulso')",
  });
  // Só o parcelado tem número de parcelas, e nele é obrigatório.
  pgm.addConstraint("expenses", "expenses_installments_check", {
    check: `(recurrence = 'parcelado') = (installments IS NOT NULL)
      AND (installments IS NULL OR installments BETWEEN 2 AND 420)`,
  });
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  // Sem a coluna, um parcelado viraria gasto fixo sem fim: apaga antes.
  pgm.sql("DELETE FROM expenses WHERE recurrence = 'parcelado'");
  pgm.dropConstraint("expenses", "expenses_installments_check");
  pgm.dropConstraint("expenses", "expenses_recurrence_check");
  pgm.addConstraint("expenses", "expenses_recurrence_check", {
    check: "recurrence IN ('mensal', 'avulso')",
  });
  pgm.dropColumns("expenses", ["installments"]);
};

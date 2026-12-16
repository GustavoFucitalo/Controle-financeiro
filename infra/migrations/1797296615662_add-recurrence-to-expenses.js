/**
 * Gastos avulsos: além dos gastos fixos (que se repetem todo mês), o usuário
 * registra gastos que acontecem uma vez só, no dia informado em `spent_on`.
 * Os gastos que já existem continuam como fixos mensais.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.addColumns("expenses", {
    recurrence: {
      type: "varchar(10)",
      notNull: true,
      default: "mensal",
      check: "recurrence IN ('mensal', 'avulso')",
    },
  });
  // Lista de avulsos por mês: filtra por usuário e data.
  pgm.createIndex("expenses", ["user_id", "spent_on"], {
    where: "recurrence = 'avulso' AND deleted_at IS NULL",
  });
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  // Sem a coluna, um avulso viraria gasto fixo mensal: apaga antes.
  pgm.sql("DELETE FROM expenses WHERE recurrence = 'avulso'");
  pgm.dropColumns("expenses", ["recurrence"]);
};

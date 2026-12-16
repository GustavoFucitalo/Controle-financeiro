/**
 * Importação da fatura do cartão:
 * - `billed_on`: vencimento da fatura em que o avulso é cobrado. Ele conta no
 *   mês da fatura, e `spent_on` continua sendo o dia da compra;
 * - `import_key`: identifica o item da fatura, para que importar o mesmo
 *   arquivo de novo não repita o gasto.
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
export const up = (pgm) => {
  pgm.addColumns("expenses", {
    billed_on: { type: "date" },
    import_key: { type: "text" },
  });
  // Fixo e parcelado já têm o mês definido por `spent_on`.
  pgm.addConstraint("expenses", "expenses_billed_on_check", {
    check: "billed_on IS NULL OR recurrence = 'avulso'",
  });
  pgm.createIndex("expenses", ["user_id", "import_key"], {
    unique: true,
    where: "import_key IS NOT NULL AND deleted_at IS NULL",
  });
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
export const down = (pgm) => {
  pgm.dropConstraint("expenses", "expenses_billed_on_check");
  pgm.dropColumns("expenses", ["billed_on", "import_key"]);
};

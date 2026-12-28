import { CATEGORIES, KINDS } from "./categories.js";
import { formatDateBR } from "./dates.js";
import { centsToInput } from "./money.js";

const RECURRENCE_LABELS = {
  mensal: "Fixo",
  parcelado: "Parcelado",
  avulso: "Avulso",
};

const date = (iso) => (iso ? formatDateBR(iso) : "");

const COLUMNS = [
  ["Descrição", (e) => safeText(e.description)],
  ["Valor (R$)", (e) => centsToInput(e.amount_cents)],
  ["Categoria", (e) => CATEGORIES[e.category]?.label ?? safeText(e.category)],
  ["Tipo", (e) => KINDS[e.kind]],
  ["Recorrência", (e) => RECURRENCE_LABELS[e.recurrence]],
  ["Parcelas", (e) => e.installments ?? ""],
  ["Data", (e) => date(e.spent_on)],
  ["Vencimento da fatura", (e) => date(e.card_due_on ?? e.billed_on)],
  ["Excluído em", (e) => date(e.ended_on)],
  [
    "Valores anteriores",
    (e) =>
      e.amounts
        .slice(0, -1)
        .map((a) => `${centsToInput(a.amount_cents)} (${date(a.effective_on)})`)
        .join(" | "),
  ],
];

/**
 * Um texto que começa com = + - ou @ viraria fórmula no Excel. O nome vem da
 * fatura, escrito por terceiros: o apóstrofo faz ser lido como texto.
 */
const safeText = (text) => (/^\s*[=+\-@]/.test(text) ? `'${text}` : text);

const field = (value) => `"${String(value).replaceAll('"', '""')}"`;

/**
 * CSV para o Excel em português: separado por ponto e vírgula, com vírgula
 * decimal e BOM (sem ele, os acentos aparecem trocados).
 */
export function expensesToCsv(expenses) {
  const rows = [
    COLUMNS.map(([title]) => title),
    ...expenses.map((e) => COLUMNS.map(([, value]) => value(e))),
  ];
  return `\uFEFF${rows.map((row) => row.map(field).join(";")).join("\r\n")}\r\n`;
}

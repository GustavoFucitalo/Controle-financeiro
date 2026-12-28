import { CATEGORIES } from "./categories.js";
import {
  isValidISODate,
  lastDayOfMonth,
  monthOf,
  shiftMonth,
  toLocalISODate,
} from "./dates.js";
import { ValidationError } from "./errors.js";
import expense from "./expense.js";
import { classifyItems, parseStatement } from "./statement.js";

function validateDueDate(value) {
  if (!isValidISODate(value) || value < "1900-01-01") {
    throw new ValidationError("Informe a data de vencimento da fatura.");
  }
  // A fatura aberta vence neste mês ou no próximo.
  if (value > lastDayOfMonth(shiftMonth(monthOf(toLocalISODate()), 1))) {
    throw new ValidationError(
      "O vencimento da fatura pode ser no máximo no próximo mês.",
    );
  }
  return value;
}

/** Lê a fatura e sugere o que fazer com cada item. Não salva nada. */
async function preview(userId, { content, due_date } = {}) {
  const dueDate = validateDueDate(due_date);
  const items = parseStatement(content);
  const expenses = await expense.listActiveByUser(userId);
  return {
    due_date: dueDate,
    items: classifyItems({ items, dueDate, expenses }),
  };
}

/**
 * Salva os itens escolhidos. O arquivo é lido de novo, e do navegador só vêm as
 * escolhas: `selections` = [{ key, recurrence, category }].
 *
 * Cada compra conta no mês em que foi feita; as parcelas, no mês em que vencem.
 * `month`: o mês da compra mais recente, para a tela mostrar o que entrou.
 */
async function importItems(userId, input = {}) {
  const { due_date, items } = await preview(userId, input);
  const { selections } = input;
  if (!Array.isArray(selections) || selections.length === 0) {
    throw new ValidationError("Escolha pelo menos um gasto para importar.");
  }

  const byKey = new Map(
    items
      .filter((item) => item.status === "new" || item.status === "existing")
      .map((item) => [item.key, item]),
  );
  const chosen = new Map();
  for (const selection of selections) {
    const item = byKey.get(selection?.key);
    // Já importado (ex.: clique duplo) ou fora da fatura: não há o que salvar.
    if (!item) continue;
    const category = selection.category ?? item.category;
    // Uma compra à vista pode ser uma assinatura (fixo), nunca um parcelado.
    const recurrence =
      item.recurrence === "avulso" && selection.recurrence === "mensal"
        ? "mensal"
        : item.recurrence;
    chosen.set(item.key, {
      description: item.description,
      amount: item.amount_cents / 100,
      category,
      kind: category === item.category ? item.kind : CATEGORIES[category]?.kind,
      recurrence,
      installments: item.installments ?? undefined,
      spent_on: item.spent_on,
      card_due_on: recurrence === "avulso" ? due_date : undefined,
      import_key: item.key,
    });
  }

  const inputs = [...chosen.values()];
  const imported = await expense.createMany(userId, inputs);
  const lastPurchase = inputs
    .filter((e) => e.recurrence === "avulso")
    .map((e) => e.spent_on)
    .sort()
    .at(-1);
  return { imported, month: monthOf(lastPurchase ?? due_date) };
}

const importer = { preview, importItems };

export default importer;

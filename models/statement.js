/**
 * Fatura do cartão em CSV (formato do Nubank: date,title,amount).
 *
 * Só leitura e classificação, sem banco: `parseStatement` transforma o arquivo
 * em itens e `classifyItems` sugere o que fazer com cada um. Quem decide o que
 * é salvo é o usuário, na tela de revisão.
 */
import { CATEGORIES } from "./categories.js";
import { isValidISODate, monthOf, shiftDate } from "./dates.js";
import { ValidationError } from "./errors.js";
import { MAX_INSTALLMENTS, MIN_INSTALLMENTS } from "./installments.js";
import { normalizeName, suggestCategory } from "./merchants.js";
import { parseToCents } from "./money.js";

const MAX_ITEMS = 1000;
export const MAX_STATEMENT_CHARS = 500_000;

const FORMAT_HELP =
  "Exporte a fatura do cartão em CSV no app do Nubank e envie o arquivo sem alterações.";

/** Linhas do CSV, com suporte a campos entre aspas ("1.234,56"). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') field += text[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      rows.push([...row, field]);
      row = [];
      field = "";
    } else if (char !== "\r") field += char;
  }
  rows.push([...row, field]);
  return rows.filter((r) => r.some((value) => value.trim() !== ""));
}

/** "Loja - Parcela 2/5" → nome "Loja", parcela 2 de 5. */
function parseTitle(title) {
  const match = /^(.*?)\s*-\s*Parcela (\d+)\/(\d+)$/i.exec(title);
  if (match) {
    const number = Number(match[2]);
    const installments = Number(match[3]);
    if (
      number >= 1 &&
      number <= installments &&
      installments >= MIN_INSTALLMENTS &&
      installments <= MAX_INSTALLMENTS
    ) {
      return { description: match[1], number, installments };
    }
  }
  return { description: title, number: null, installments: null };
}

/** Itens da fatura. Pagamentos e estornos vêm com valor negativo. */
export function parseStatement(content) {
  if (typeof content !== "string" || content.trim() === "") {
    throw new ValidationError("O arquivo está vazio.", FORMAT_HELP);
  }
  if (content.length > MAX_STATEMENT_CHARS) {
    throw new ValidationError("O arquivo é grande demais.", FORMAT_HELP);
  }

  const [header, ...rows] = parseCsv(content.replace(/^\uFEFF/, ""));
  const columns = header.map((name) => name.trim().toLowerCase());
  const [dateAt, titleAt, amountAt] = ["date", "title", "amount"].map((name) =>
    columns.indexOf(name),
  );
  if (dateAt < 0 || titleAt < 0 || amountAt < 0) {
    throw new ValidationError(
      "Este arquivo não parece uma fatura do cartão do Nubank em CSV.",
      FORMAT_HELP,
    );
  }
  if (rows.length === 0) {
    throw new ValidationError("A fatura não tem nenhum gasto.", FORMAT_HELP);
  }
  if (rows.length > MAX_ITEMS) {
    throw new ValidationError("A fatura tem itens demais.", FORMAT_HELP);
  }

  return rows.map((row, i) => {
    const date = row[dateAt]?.trim();
    // Sem caracteres de controle: não aparecem, e o banco recusa alguns.
    const title = row[titleAt]
      ?.replace(/\p{Cc}+/gu, " ")
      .trim()
      .slice(0, 120);
    const amount = row[amountAt]?.trim() ?? "";
    let cents;
    try {
      // "- 1.606,91": o sinal vem separado do número.
      cents = parseToCents(amount.replace(/^-\s*/, ""), { allowZero: true });
    } catch {
      cents = null;
    }
    if (!isValidISODate(date) || !title || cents === null) {
      throw new ValidationError(
        `Não foi possível ler o item ${i + 1} da fatura.`,
        FORMAT_HELP,
      );
    }
    return {
      date,
      ...parseTitle(title),
      amount_cents: amount.startsWith("-") ? -cents : cents,
    };
  });
}

/**
 * Identidade do item entre importações. A parcela 2/5 da próxima fatura tem a
 * mesma chave da 1/5: é a mesma compra, com o mesmo mês de início.
 */
function baseKey(item) {
  const name = normalizeName(item.description);
  return item.recurrence === "parcelado"
    ? `parcelado|${monthOf(item.spent_on)}|${name}|${item.amount_cents}|${item.installments}`
    : `avulso|${item.spent_on}|${name}|${item.amount_cents}`;
}

/** O gasto fixo já cadastrado é esta cobrança? ("Youtube Premium" e afins) */
function matchesFixed(item, expense) {
  const itemName = normalizeName(item.description).replaceAll(" ", "");
  const words = normalizeName(expense.description)
    .split(" ")
    .filter((word) => word.length >= 4);
  if (words.length === 0) return false;
  // O nome inteiro basta, mesmo com reajuste; só parte dele exige o valor igual.
  return (
    words.every((word) => itemName.includes(word)) ||
    (item.amount_cents === expense.amount_cents &&
      words.some((word) => itemName.includes(word)))
  );
}

/** Mesma compra parcelada. A 1ª parcela pode diferir em centavos das outras. */
const matchesInstallment = (item, expense) =>
  item.installments === expense.installments &&
  monthOf(item.spent_on) === monthOf(expense.spent_on) &&
  Math.abs(item.amount_cents - expense.amount_cents) < item.installments;

const matchesOneOff = (item, expense) =>
  item.spent_on === expense.spent_on &&
  item.amount_cents === expense.amount_cents;

/**
 * Sugere o que fazer com cada item. `status`:
 * - "new": gasto novo;
 * - "existing": parece um gasto que o usuário já cadastrou (`match`);
 * - "imported": já veio de uma importação anterior;
 * - "payment" / "refund": pagamento da fatura / estorno. Não são gastos.
 *
 * `expenses`: gastos ativos do usuário, do mais recente ao mais antigo.
 */
export function classifyItems({ items, dueDate, expenses }) {
  const occurrences = new Map();
  const claimed = new Set();
  // Consultas por loja e por importação, feitas uma vez: com muitos gastos,
  // procurar em todos a cada item da fatura demorava segundos.
  const byName = new Map();
  const byImportKey = new Map();
  for (const e of expenses) {
    const name = normalizeName(e.description);
    // O primeiro é o mais recente.
    if (!byName.has(name)) byName.set(name, e);
    if (e.import_key) byImportKey.set(e.import_key, e);
  }
  const claim = (predicate) => {
    const found = expenses.find((e) => !claimed.has(e.id) && predicate(e));
    if (found) claimed.add(found.id);
    return found;
  };

  const classified = items.map((raw) => {
    const isInstallment = raw.installments !== null;
    const item = {
      description: raw.description,
      amount_cents: raw.amount_cents,
      recurrence: isInstallment ? "parcelado" : "avulso",
      installments: raw.installments,
      installment_number: raw.number,
      purchased_on: raw.date,
      // Parcelado: o dia da 1ª parcela, contando para trás desde esta fatura.
      spent_on: isInstallment ? shiftDate(dueDate, 1 - raw.number) : raw.date,
    };

    // Duas compras iguais no mesmo dia são válidas: a 2ª ganha o número 2.
    const base = baseKey(item);
    const occurrence = (occurrences.get(base) ?? 0) + 1;
    occurrences.set(base, occurrence);
    item.key = `${base}|${occurrence}`;

    // A correção que o usuário fez antes nesta loja vale mais que a sugestão.
    const known = byName.get(normalizeName(item.description));
    item.category = known?.category ?? suggestCategory(item.description);
    item.kind = known?.kind ?? CATEGORIES[item.category].kind;
    return item;
  });

  // Primeiro os já importados, para um item novo não tomar o gasto de outro.
  for (const item of classified) {
    if (item.amount_cents <= 0) {
      item.status = /^pagamento\b/i.test(item.description)
        ? "payment"
        : "refund";
    } else if (byImportKey.has(item.key)) {
      claimed.add(byImportKey.get(item.key).id);
      item.status = "imported";
    }
  }
  for (const item of classified) {
    if (item.status) continue;
    const match =
      claim(
        (e) =>
          e.recurrence === item.recurrence &&
          (item.recurrence === "parcelado"
            ? matchesInstallment(item, e)
            : !e.import_key && matchesOneOff(item, e)),
      ) ?? claim((e) => e.recurrence === "mensal" && matchesFixed(item, e));
    item.status = match ? "existing" : "new";
    if (match) item.match = match.description;
  }
  return classified;
}

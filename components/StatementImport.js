"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import { CATEGORIES } from "@/models/categories.js";
import { formatDateBR, formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";
import { MAX_STATEMENT_CHARS } from "@/models/statement.js";
import DateField from "./DateField.js";

const IGNORED_TEXTS = {
  imported: "Já importado",
  payment: "Pagamento da fatura",
  refund: "Estorno: se for de uma compra da lista, desmarque-a",
};

/** O Nubank põe a data da fatura no nome: "Cartao-Nubank_2027-01-09.csv". */
const dateFromFileName = (name) => /\d{4}-\d{2}-\d{2}/.exec(name)?.[0] ?? "";

/** Importa a fatura do cartão (CSV): escolher o arquivo, revisar e confirmar. */
export default function StatementImport() {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  async function run(action) {
    setPending(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  async function handleFile(event) {
    const file = event.target.files[0];
    setItems(null);
    setContent("");
    setError("");
    setNotice("");
    if (!file) return;
    if (file.size > MAX_STATEMENT_CHARS) {
      setError("O arquivo é grande demais para ser uma fatura.");
      return;
    }
    setDueDate(dateFromFileName(file.name));
    setContent(await file.text());
  }

  const review = (event) => {
    event.preventDefault();
    run(async () => {
      const preview = await apiRequest("/api/v1/statements/preview", {
        method: "POST",
        body: { content, due_date: dueDate },
      });
      setItems(
        preview.items.map((item) => ({
          ...item,
          selected: item.status === "new",
        })),
      );
    });
  };

  const confirmImport = () =>
    run(async () => {
      const { imported, month } = await apiRequest("/api/v1/statements", {
        method: "POST",
        body: {
          content,
          due_date: dueDate,
          selections: selected.map(({ key, recurrence, category }) => ({
            key,
            recurrence,
            category,
          })),
        },
      });
      setItems(null);
      setNotice(
        `${imported} ${imported === 1 ? "gasto importado" : "gastos importados"}. Mostrando ${formatMonthBR(month)}.`,
      );
      // Mostra o mês da compra mais recente, que pode não ser o atual.
      router.push(`/painel/transacoes?mes=${month}`, { scroll: false });
      router.refresh();
    });

  const change = (key, changes) =>
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, ...changes } : item)),
    );

  const selectable = (items ?? []).filter(
    (i) => i.status === "new" || i.status === "existing",
  );
  const ignored = (items ?? []).filter((i) => i.status in IGNORED_TEXTS);
  const selected = selectable.filter((i) => i.selected);
  const totalCents = selected.reduce((sum, i) => sum + i.amount_cents, 0);

  return (
    <details className="disclosure statement-import">
      <summary className="btn ghost">Importar fatura</summary>
      <p className="muted small">
        Use o arquivo CSV da fatura do cartão do Nubank.
      </p>
      <form className="statement-file" onSubmit={review}>
        <label className="grow">
          Arquivo da fatura
          <input type="file" accept=".csv,text/csv" onChange={handleFile} />
        </label>
        <DateField
          label="Vencimento da fatura"
          type="date"
          value={dueDate}
          onChange={(date) => {
            setDueDate(date);
            // As parcelas são calculadas a partir do vencimento.
            setItems(null);
          }}
        />
        <button className="btn primary" disabled={pending || !content}>
          {pending && !items ? "Lendo..." : "Revisar gastos"}
        </button>
      </form>
      <p className="muted small">
        Nada é salvo antes de você confirmar, e o arquivo não fica guardado.
        Cada compra conta no mês em que foi feita; as parcelas, no mês em que
        vencem.
      </p>

      {items && (
        <>
          <ul className="statement-items">
            {selectable.map((item) => (
              <StatementItem key={item.key} item={item} onChange={change} />
            ))}
          </ul>
          {ignored.length > 0 && (
            <details className="statement-ignored">
              <summary className="small muted">
                {ignored.length}{" "}
                {ignored.length === 1 ? "item ignorado" : "itens ignorados"}
              </summary>
              <ul>
                {ignored.map((item) => (
                  <li key={item.key} className="small">
                    {item.description} ({formatBRL(item.amount_cents)}):{" "}
                    <span className="muted">{IGNORED_TEXTS[item.status]}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <div className="statement-actions">
            <span>
              {selected.length} de {selectable.length} selecionados ·{" "}
              <strong>{formatBRL(totalCents)}</strong>
            </span>
            <button
              type="button"
              className="btn ghost"
              onClick={() => setItems(null)}
              disabled={pending}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={confirmImport}
              disabled={pending || selected.length === 0}
            >
              {pending ? "Importando..." : "Importar selecionados"}
            </button>
          </div>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="success" role="status">
          {notice}
        </p>
      )}
    </details>
  );
}

function StatementItem({ item, onChange }) {
  const isInstallment = item.installments !== null;
  return (
    <li className={item.selected ? "" : "unselected"}>
      <label className="statement-name">
        <input
          type="checkbox"
          checked={item.selected}
          onChange={(e) => onChange(item.key, { selected: e.target.checked })}
        />
        <span>
          <strong>{item.description}</strong>
          <span className="muted small">
            {formatDateBR(item.purchased_on)}
            {item.status === "existing" &&
              ` · parece já cadastrado em “${item.match}”`}
          </span>
        </span>
      </label>
      {isInstallment ? (
        <span className="statement-type recurrence-parcelado">
          Parcela {item.installment_number} de {item.installments}
        </span>
      ) : (
        <select
          aria-label={`Recorrência de ${item.description}`}
          value={item.recurrence}
          onChange={(e) => onChange(item.key, { recurrence: e.target.value })}
        >
          <option value="avulso">Avulso</option>
          <option value="mensal">Fixo (todo mês)</option>
        </select>
      )}
      <select
        aria-label={`Categoria de ${item.description}`}
        value={item.category}
        onChange={(e) => onChange(item.key, { category: e.target.value })}
      >
        {Object.entries(CATEGORIES).map(([key, c]) => (
          <option key={key} value={key}>
            {c.label}
          </option>
        ))}
      </select>
      <span className="amount">{formatBRL(item.amount_cents)}</span>
    </li>
  );
}

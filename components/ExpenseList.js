"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import { CATEGORIES, KINDS, RECURRENCES } from "@/models/categories.js";
import { formatDateBR, formatMonthBR } from "@/models/dates.js";
import {
  installmentNumber,
  lastInstallmentMonth,
  MAX_INSTALLMENTS,
  maxSpentOn,
  MIN_INSTALLMENTS,
} from "@/models/installments.js";
import { centsToInput, formatBRL } from "@/models/money.js";
import DateField from "./DateField.js";
import { CategoryIcon } from "./Icon.js";

/** `month`: o mês mostrado, para dizer em que parcela cada compra está. */
export default function ExpenseList({ expenses, today, month, emptyText }) {
  if (expenses.length === 0) {
    return <p className="muted empty">{emptyText}</p>;
  }

  return (
    <ul className="expense-list">
      {expenses.map((e) => (
        <ExpenseItem key={e.id} expense={e} today={today} month={month} />
      ))}
    </ul>
  );
}

/** Quando o gasto acontece: dia, início ou em que parcela está. */
function scheduleText(expense, month) {
  if (expense.recurrence === "avulso") {
    const day = formatDateBR(expense.spent_on);
    const dueOn = expense.card_due_on ?? expense.billed_on;
    return dueOn ? `${day} · fatura de ${formatDateBR(dueOn)}` : day;
  }
  if (expense.recurrence === "parcelado") {
    const number = installmentNumber(expense, month);
    const current =
      number < 1
        ? `Começa em ${formatDateBR(expense.spent_on)}`
        : `Parcela ${number} de ${expense.installments}`;
    return `${current} · última em ${formatMonthBR(lastInstallmentMonth(expense))}`;
  }
  return `Desde ${formatDateBR(expense.spent_on)}`;
}

function ExpenseItem({ expense, today, month }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function startEdit() {
    setForm({
      description: expense.description,
      amount: centsToInput(expense.amount_cents),
      category: expense.category,
      kind: expense.kind,
      spent_on: expense.spent_on,
      recurrence: expense.recurrence,
      installments: expense.installments ?? "",
    });
    setError("");
    setEditing(true);
  }

  async function run(action) {
    setPending(true);
    setError("");
    try {
      await action();
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  /** O que acontece com o gasto na evolução mensal depois de excluído. */
  function removalText() {
    if (expense.recurrence === "avulso") return "O gasto avulso será apagado.";
    if (expense.spent_on > today) {
      return "As parcelas ainda não começaram, então nada fica na evolução mensal.";
    }
    return "Ele sai da lista e do diagnóstico, mas continua na evolução mensal até hoje.";
  }

  function changeRecurrence(recurrence) {
    // Só o parcelado aceita data futura: ao sair dele, volta para hoje.
    const spent_on =
      form.spent_on > maxSpentOn(recurrence, today) ? today : form.spent_on;
    setForm({ ...form, recurrence, spent_on });
  }

  const save = (event) => {
    event.preventDefault();
    run(() =>
      apiRequest(`/api/v1/expenses/${expense.id}`, {
        method: "PATCH",
        body: form,
      }),
    );
  };

  const remove = () => {
    const ok = confirm(`Excluir "${expense.description}"?\n\n${removalText()}`);
    if (!ok) return;
    run(() =>
      apiRequest(`/api/v1/expenses/${expense.id}`, { method: "DELETE" }),
    );
  };

  if (editing) {
    return (
      <li className="expense-item editing">
        <form className="expense-form" onSubmit={save}>
          <input
            aria-label="Descrição"
            maxLength={120}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
          <input
            aria-label="Valor"
            inputMode="decimal"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />
          <DateField
            label="Data do gasto"
            hideLabel
            type="date"
            value={form.spent_on}
            max={maxSpentOn(form.recurrence, today)}
            onChange={(date) => setForm({ ...form, spent_on: date })}
          />
          <select
            aria-label="Recorrência"
            value={form.recurrence}
            onChange={(e) => changeRecurrence(e.target.value)}
          >
            {Object.entries(RECURRENCES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          {form.recurrence === "parcelado" && (
            <input
              aria-label="Número de parcelas"
              type="number"
              min={MIN_INSTALLMENTS}
              max={MAX_INSTALLMENTS}
              placeholder="Parcelas"
              value={form.installments}
              onChange={(e) =>
                setForm({ ...form, installments: e.target.value })
              }
              required
            />
          )}
          <select
            aria-label="Categoria"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            {Object.entries(CATEGORIES).map(([key, c]) => (
              <option key={key} value={key}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Tipo"
            value={form.kind}
            onChange={(e) => setForm({ ...form, kind: e.target.value })}
          >
            {Object.entries(KINDS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <div className="actions">
            <button className="btn primary small" disabled={pending}>
              Salvar
            </button>
            <button
              type="button"
              className="btn ghost small"
              onClick={() => setEditing(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn danger small"
              onClick={remove}
              disabled={pending}
            >
              Excluir
            </button>
          </div>
          {error && (
            <p className="error span-all" role="alert">
              {error}
            </p>
          )}
        </form>
      </li>
    );
  }

  return (
    <li className="expense-item glow">
      <div className="expense-name">
        <CategoryIcon category={expense.category} />
        <div>
          <strong>{expense.description}</strong>
          <span className="muted small expense-date">
            {CATEGORIES[expense.category]?.label ?? expense.category} ·{" "}
            {scheduleText(expense, month)}
          </span>
        </div>
      </div>
      <div className="expense-right">
        <span className="amount">
          {expense.installments && `${expense.installments}x `}
          {formatBRL(expense.amount_cents)}
        </span>
        {!expense.locked && (
          <button
            className="btn ghost small"
            onClick={startEdit}
            aria-label={`Editar ${expense.description}`}
          >
            Editar
          </button>
        )}
      </div>
      {error && <p className="error">{error}</p>}
    </li>
  );
}

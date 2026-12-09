"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import { CATEGORIES, KINDS } from "@/models/categories.js";
import { centsToInput, formatBRL } from "@/models/money.js";

export default function ExpenseList({ expenses }) {
  if (expenses.length === 0) {
    return (
      <p className="muted empty">
        Nenhum gasto cadastrado ainda. Adicione o primeiro acima.
      </p>
    );
  }

  return (
    <ul className="expense-list">
      {expenses.map((e) => (
        <ExpenseItem key={e.id} expense={e} />
      ))}
    </ul>
  );
}

function ExpenseItem({ expense }) {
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
    if (!confirm(`Excluir "${expense.description}"?`)) return;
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
          </div>
          {error && <p className="error span-all">{error}</p>}
        </form>
      </li>
    );
  }

  return (
    <li className="expense-item">
      <div>
        <strong>{expense.description}</strong>
        <span className="tags">
          <span className="tag">
            {CATEGORIES[expense.category]?.label ?? expense.category}
          </span>
          <span className={`tag ${expense.kind}`}>{KINDS[expense.kind]}</span>
        </span>
      </div>
      <div className="expense-right">
        <span className="amount">{formatBRL(expense.amount_cents)}</span>
        <button
          className="btn ghost small"
          onClick={startEdit}
          disabled={pending}
        >
          Editar
        </button>
        <button
          className="btn danger small"
          onClick={remove}
          disabled={pending}
        >
          Excluir
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </li>
  );
}

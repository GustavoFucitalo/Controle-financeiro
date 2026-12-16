"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import { CATEGORIES, KINDS } from "@/models/categories.js";

const EMPTY = {
  description: "",
  amount: "",
  category: "alimentacao",
  kind: "necessidade",
};

/** `today`: data de hoje (AAAA-MM-DD, fuso de Brasília), vinda do servidor. */
export default function ExpenseForm({ today }) {
  const router = useRouter();
  const [form, setForm] = useState({ ...EMPTY, spent_on: today });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function update(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // Ao trocar de categoria, sugere o tipo mais comum para ela.
      if (field === "category") next.kind = CATEGORIES[value].kind;
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await apiRequest("/api/v1/expenses", { method: "POST", body: form });
      // Mantém data, categoria e tipo para cadastrar vários gastos parecidos.
      setForm({
        ...EMPTY,
        category: form.category,
        kind: form.kind,
        spent_on: form.spent_on,
      });
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="expense-form" onSubmit={handleSubmit}>
      <label className="span-2">
        Descrição
        <input
          placeholder="Ex.: Aluguel, mercado, academia..."
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          maxLength={120}
          required
        />
      </label>
      <label>
        Valor mensal (R$)
        <input
          inputMode="decimal"
          placeholder="0,00"
          value={form.amount}
          onChange={(e) => update("amount", e.target.value)}
          required
        />
      </label>
      <label>
        Data do gasto
        <input
          type="date"
          value={form.spent_on}
          max={today}
          onChange={(e) => update("spent_on", e.target.value)}
          required
        />
      </label>
      <label>
        Categoria
        <select
          value={form.category}
          onChange={(e) => update("category", e.target.value)}
        >
          {Object.entries(CATEGORIES).map(([key, c]) => (
            <option key={key} value={key}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Tipo
        <select
          value={form.kind}
          onChange={(e) => update("kind", e.target.value)}
        >
          {Object.entries(KINDS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <button className="btn primary" disabled={pending}>
        {pending ? "Adicionando..." : "+ Adicionar gasto"}
      </button>
      {error && (
        <p className="error span-all" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

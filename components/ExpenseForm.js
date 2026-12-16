"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import { CATEGORIES, KINDS, RECURRENCES } from "@/models/categories.js";
import { formatMonthBR, monthOf } from "@/models/dates.js";
import {
  lastInstallmentMonth,
  MAX_INSTALLMENTS,
  maxSpentOn,
  MIN_INSTALLMENTS,
} from "@/models/installments.js";

/** Textos do formulário para cada recorrência. */
const FIELD_TEXTS = {
  mensal: {
    placeholder: "Ex.: Aluguel, internet, academia...",
    amount: "Valor mensal (R$)",
    date: "Começou em",
  },
  parcelado: {
    placeholder: "Ex.: Perfume, celular, empréstimo...",
    amount: "Valor da parcela (R$)",
    date: "Data da 1ª parcela",
  },
  avulso: {
    placeholder: "Ex.: Farmácia, presente, conserto...",
    amount: "Valor (R$)",
    date: "Data do gasto",
  },
};

const EMPTY = {
  recurrence: "avulso",
  description: "",
  amount: "",
  installments: "",
  category: "alimentacao",
  kind: "necessidade",
};

/**
 * `today`: data de hoje (AAAA-MM-DD, fuso de Brasília), vinda do servidor.
 * `shownMonth`: mês (AAAA-MM) dos avulsos que a lista está mostrando.
 */
export default function ExpenseForm({ today, shownMonth }) {
  const router = useRouter();
  const [form, setForm] = useState({ ...EMPTY, spent_on: today });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  function update(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // Ao trocar de categoria, sugere o tipo mais comum para ela.
      if (field === "category") next.kind = CATEGORIES[value].kind;
      // Só o parcelado aceita data futura: ao sair dele, volta para hoje.
      if (next.spent_on > maxSpentOn(next.recurrence, today)) {
        next.spent_on = today;
      }
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPending(true);
    try {
      await apiRequest("/api/v1/expenses", { method: "POST", body: form });
      // Avulso de outro mês não aparece na lista que está na tela: avisa onde ele foi parar.
      const month = monthOf(form.spent_on);
      if (form.recurrence === "avulso" && month !== shownMonth) {
        setNotice(`Gasto adicionado nos avulsos de ${formatMonthBR(month)}.`);
      }
      if (form.recurrence === "parcelado") {
        const lastMonth = lastInstallmentMonth({
          spent_on: form.spent_on,
          installments: Number(form.installments),
        });
        if (lastMonth < monthOf(today)) {
          setNotice(
            `As parcelas terminaram em ${formatMonthBR(lastMonth)}: o gasto aparece só na evolução mensal.`,
          );
        }
      }
      // Mantém recorrência, data, categoria e tipo para cadastrar vários gastos parecidos.
      setForm({
        ...EMPTY,
        recurrence: form.recurrence,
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

  const texts = FIELD_TEXTS[form.recurrence];

  return (
    <form className="expense-form" onSubmit={handleSubmit}>
      <div
        className="segmented span-all recurrence-toggle"
        role="radiogroup"
        aria-label="Recorrência do gasto"
      >
        {Object.entries(RECURRENCES).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={form.recurrence === key}
            className={`recurrence-${key} ${form.recurrence === key ? "selected" : ""}`}
            onClick={() => update("recurrence", key)}
          >
            {label}
          </button>
        ))}
      </div>
      <label>
        Descrição
        <input
          placeholder={texts.placeholder}
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          maxLength={120}
          required
        />
      </label>
      <label>
        {texts.amount}
        <input
          inputMode="decimal"
          placeholder="0,00"
          value={form.amount}
          onChange={(e) => update("amount", e.target.value)}
          required
        />
      </label>
      {form.recurrence === "parcelado" && (
        <label>
          Parcelas
          <input
            type="number"
            min={MIN_INSTALLMENTS}
            max={MAX_INSTALLMENTS}
            placeholder="Ex.: 5"
            value={form.installments}
            onChange={(e) => update("installments", e.target.value)}
            required
          />
        </label>
      )}
      <label>
        {texts.date}
        <input
          type="date"
          value={form.spent_on}
          max={maxSpentOn(form.recurrence, today)}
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
      {notice && (
        <p className="success span-all" role="status">
          {notice}
        </p>
      )}
    </form>
  );
}

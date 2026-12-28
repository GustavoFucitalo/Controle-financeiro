"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import { formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";

/** Rendas que valem só por alguns meses, somadas à renda fixa. */
export default function ExtraIncomes({ extraIncomes, defaultMonth }) {
  const router = useRouter();
  const emptyForm = {
    description: "",
    amount: "",
    start_month: defaultMonth,
    end_month: defaultMonth,
  };
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function run(action) {
    setPending(true);
    setError("");
    try {
      await action();
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  const add = (event) => {
    event.preventDefault();
    run(async () => {
      await apiRequest("/api/v1/extra-incomes", { method: "POST", body: form });
      setForm(emptyForm);
    });
  };

  const remove = (item) => {
    if (!confirm(`Excluir a renda temporária "${item.description}"?`)) return;
    run(() =>
      apiRequest(`/api/v1/extra-incomes/${item.id}`, { method: "DELETE" }),
    );
  };

  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    required: true,
  });

  return (
    <div className="extra-incomes">
      {extraIncomes.length > 0 && (
        <ul className="expense-list">
          {extraIncomes.map((item) => (
            <li key={item.id} className="expense-item">
              <div>
                <strong>{item.description}</strong>
                <span className="muted small expense-date">
                  {item.start_month === item.end_month
                    ? `Só em ${formatMonthBR(item.start_month)}`
                    : `De ${formatMonthBR(item.start_month)} a ${formatMonthBR(item.end_month)}`}
                </span>
              </div>
              <div className="expense-right">
                <span className="amount">
                  + {formatBRL(item.amount_cents)}/mês
                </span>
                <button
                  type="button"
                  className="btn danger small"
                  onClick={() => remove(item)}
                  disabled={pending}
                >
                  Excluir
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <details>
        <summary>Adicionar renda temporária</summary>
        <p className="muted small">
          Para o que tem data para acabar, como um auxílio. O valor soma à renda
          fixa só nesses meses.
        </p>
        <form className="extra-income-form" onSubmit={add}>
          <label>
            Descrição
            <input
              placeholder="Ex.: Auxílio, freela..."
              maxLength={120}
              {...field("description")}
            />
          </label>
          <label>
            Valor por mês (R$)
            <input
              inputMode="decimal"
              placeholder="0,00"
              {...field("amount")}
            />
          </label>
          <label>
            Primeiro mês
            <input
              type="month"
              placeholder="AAAA-MM"
              {...field("start_month")}
            />
          </label>
          <label>
            Último mês
            <input
              type="month"
              placeholder="AAAA-MM"
              min={form.start_month}
              {...field("end_month")}
            />
          </label>
          <button className="btn primary" disabled={pending}>
            {pending ? "Salvando..." : "Adicionar"}
          </button>
        </form>
      </details>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

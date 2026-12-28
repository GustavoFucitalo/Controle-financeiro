"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import { formatMonthBR } from "@/models/dates.js";
import { centsToInput, formatBRL } from "@/models/money.js";
import DateField from "./DateField.js";

const PATH = "/api/v1/extra-incomes";

/** Rendas que valem só por alguns meses, somadas à renda fixa. */
export default function ExtraIncomes({ extraIncomes, defaultMonth }) {
  // Muda a cada renda adicionada, para o formulário voltar vazio.
  const [added, setAdded] = useState(0);

  return (
    <div className="extra-incomes">
      {extraIncomes.length > 0 && (
        <ul className="expense-list">
          {extraIncomes.map((item) => (
            <ExtraIncomeItem key={item.id} item={item} />
          ))}
        </ul>
      )}

      <details>
        <summary>Adicionar renda temporária</summary>
        <p className="muted small">
          Para o que tem data para acabar, como um auxílio. O valor soma à renda
          fixa só nesses meses.
        </p>
        <ExtraIncomeForm
          key={added}
          initial={{
            description: "",
            amount: "",
            start_month: defaultMonth,
            end_month: defaultMonth,
          }}
          path={PATH}
          method="POST"
          submitText="Adicionar"
          onDone={() => setAdded(added + 1)}
        />
      </details>
    </div>
  );
}

function ExtraIncomeItem({ item }) {
  const [editing, setEditing] = useState(false);
  const close = () => setEditing(false);

  if (editing) {
    return (
      <li className="expense-item editing">
        <ExtraIncomeForm
          initial={{
            description: item.description,
            amount: centsToInput(item.amount_cents),
            start_month: item.start_month,
            end_month: item.end_month,
          }}
          path={`${PATH}/${item.id}`}
          method="PUT"
          submitText="Salvar"
          onDone={close}
          onCancel={close}
        />
      </li>
    );
  }

  return (
    <li className="expense-item">
      <div>
        <strong>{item.description}</strong>
        <span className="muted small expense-date">
          {item.start_month === item.end_month
            ? `Só em ${formatMonthBR(item.start_month)}`
            : `De ${formatMonthBR(item.start_month)} a ${formatMonthBR(item.end_month)}`}
        </span>
      </div>
      <div className="expense-right">
        <span className="amount">+ {formatBRL(item.amount_cents)}/mês</span>
        <button
          type="button"
          className="btn ghost small"
          aria-label={`Editar ${item.description}`}
          onClick={() => setEditing(true)}
        >
          Editar
        </button>
      </div>
    </li>
  );
}

/** Com `onCancel`, edita uma renda que já existe e também pode excluí-la. */
function ExtraIncomeForm({
  initial,
  path,
  method,
  submitText,
  onDone,
  onCancel,
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function send(options) {
    setPending(true);
    setError("");
    try {
      await apiRequest(path, options);
      onDone();
      router.refresh();
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  }

  const save = (event) => {
    event.preventDefault();
    send({ method, body: form });
  };
  const remove = () => {
    if (confirm(`Excluir a renda temporária "${initial.description}"?`)) {
      send({ method: "DELETE" });
    }
  };
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    required: true,
  });

  return (
    <form className="extra-income-form" onSubmit={save}>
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
        <input inputMode="decimal" placeholder="0,00" {...field("amount")} />
      </label>
      <DateField
        label="Primeiro mês"
        type="month"
        value={form.start_month}
        onChange={(start) =>
          setForm({
            ...form,
            start_month: start,
            // O último mês nunca fica antes do primeiro.
            end_month: form.end_month < start ? start : form.end_month,
          })
        }
      />
      <DateField
        label="Último mês"
        type="month"
        min={form.start_month}
        value={form.end_month}
        onChange={(end) => setForm({ ...form, end_month: end })}
      />
      <div className="actions">
        <button className="btn primary small" disabled={pending}>
          {pending ? "Salvando..." : submitText}
        </button>
        {onCancel && (
          <>
            <button
              type="button"
              className="btn ghost small"
              onClick={onCancel}
              disabled={pending}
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
          </>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

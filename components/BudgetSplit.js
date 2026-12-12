"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import {
  BUDGET_PARTS,
  formatBudget,
  isSuggestedBudget,
  SUGGESTED_BUDGET,
} from "@/models/budget.js";
import { formatBRL } from "@/models/money.js";

const toInputs = (budget) =>
  Object.fromEntries(BUDGET_PARTS.map(({ key }) => [key, String(budget[key])]));

const toNumber = (text) => {
  const n = Number(text);
  return text.trim() !== "" && Number.isFinite(n) ? n : 0;
};

/** Card com a divisão da renda: sugestão 50/30/20 ou porcentagens do usuário. */
export default function BudgetSplit({ budget, incomeCents }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [inputs, setInputs] = useState(() => toInputs(budget));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const draft = Object.fromEntries(
    BUDGET_PARTS.map(({ key }) => [key, toNumber(inputs[key])]),
  );
  const shown = editing ? draft : budget;
  const total = draft.necessidade + draft.desejo + draft.poupanca;
  const allIntegers = BUDGET_PARTS.every(
    ({ key }) =>
      Number.isInteger(draft[key]) && draft[key] >= 0 && draft[key] <= 100,
  );
  const valid = allIntegers && total === 100;
  const suggested = isSuggestedBudget(budget);

  async function save(next) {
    setPending(true);
    setError("");
    try {
      await apiRequest("/api/v1/user", {
        method: "PATCH",
        body: { budget: next },
      });
      setEditing(false);
      setInputs(toInputs(next));
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  function startEditing() {
    setInputs(toInputs(budget));
    setError("");
    setEditing(true);
  }

  function cancel() {
    setInputs(toInputs(budget));
    setError("");
    setEditing(false);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (valid) save(draft);
  }

  return (
    <div className="card budget-split">
      <div className="budget-head">
        <span className="label">Divisão da renda</span>
        <span className={`tag ${suggested ? "suggested" : "custom"}`}>
          {suggested ? "Sugerida" : "Personalizada"}
        </span>
      </div>

      <div
        className="budget-track"
        role="img"
        aria-label={`Divisão ${formatBudget(shown)}`}
      >
        {BUDGET_PARTS.map(({ key }) => (
          <div
            key={key}
            className={`budget-seg ${key}`}
            style={{ width: `${Math.min(Math.max(shown[key], 0), 100)}%` }}
          />
        ))}
      </div>

      {!editing ? (
        <>
          <ul className="budget-list">
            {BUDGET_PARTS.map(({ key, label }) => (
              <li key={key}>
                <span className={`dot ${key}`} aria-hidden="true" />
                <span className="grow-text">{label}</span>
                <strong>{budget[key]}%</strong>
                {incomeCents > 0 && (
                  <span className="muted small budget-amount">
                    {formatBRL(Math.round((incomeCents * budget[key]) / 100))}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="muted small">
            {suggested
              ? "Sugestão 50/30/20: um bom ponto de partida. Ajuste à sua realidade."
              : `Você está usando a sua própria divisão (${formatBudget(budget)}).`}
          </p>
          <div className="budget-actions">
            <button
              type="button"
              className="btn ghost small"
              onClick={startEditing}
            >
              Personalizar
            </button>
            {!suggested && (
              <button
                type="button"
                className="btn ghost small"
                disabled={pending}
                onClick={() => save(SUGGESTED_BUDGET)}
              >
                {pending ? "Salvando..." : "Usar 50/30/20"}
              </button>
            )}
          </div>
        </>
      ) : (
        <form className="budget-form" onSubmit={handleSubmit}>
          {BUDGET_PARTS.map(({ key, label }) => (
            <label key={key} className="budget-field">
              <span>
                <span className={`dot ${key}`} aria-hidden="true" /> {label}
              </span>
              <span className="percent-input">
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="100"
                  step="1"
                  value={inputs[key]}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  required
                />
                %
              </span>
            </label>
          ))}

          <p className={`small ${valid ? "positive" : "negative"}`}>
            Total: {total}%
            {allIntegers && total < 100 && ` (faltam ${100 - total}%)`}
            {allIntegers && total > 100 && ` (passou ${total - 100}%)`}
            {!allIntegers && " (use números inteiros de 0 a 100)"}
          </p>

          <div className="budget-actions">
            <button className="btn primary small" disabled={pending || !valid}>
              {pending ? "Salvando..." : "Salvar"}
            </button>
            <button type="button" className="btn ghost small" onClick={cancel}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn ghost small"
              onClick={() => setInputs(toInputs(SUGGESTED_BUDGET))}
            >
              Sugestão 50/30/20
            </button>
          </div>
        </form>
      )}

      {error && <p className="error">{error}</p>}
    </div>
  );
}

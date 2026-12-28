"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { apiRequest } from "@/lib/api.js";
import {
  BUDGET_PARTS,
  BUDGET_PRESETS,
  changeBudgetPart,
  formatBudget,
  isSuggestedBudget,
} from "@/models/budget.js";
import { formatBRL } from "@/models/money.js";
import Icon from "./Icon.js";

const PART_INFO = {
  necessidade: { icon: "home", hint: "Contas, mercado, transporte" },
  desejo: { icon: "heart", hint: "Lazer, compras, assinaturas" },
  poupanca: { icon: "trend", hint: "Reserva e investimentos" },
};

/**
 * Divisão da renda, ajustada com controles deslizantes. Mexer em uma parte
 * compensa nas outras, então a soma é sempre 100%.
 */
export default function BudgetSplit({ budget, incomeCents }) {
  const router = useRouter();
  const [saved, setSaved] = useState(budget);
  const [draft, setDraft] = useState(budget);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  // Enquanto arrasta, a conta parte sempre da divisão do início do gesto:
  // assim, ir e voltar com o controle não bagunça as outras partes.
  const dragStart = useRef(null);

  const changed = formatBudget(draft) !== formatBudget(saved);

  function update(next) {
    setDraft(next);
    setError("");
    setStatus("");
  }

  const endDrag = () => {
    dragStart.current = null;
  };

  async function save() {
    setPending(true);
    setError("");
    try {
      await apiRequest("/api/v1/user", {
        method: "PATCH",
        body: { budget: draft },
      });
      setSaved(draft);
      setStatus("Divisão salva.");
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card budget-split">
      <div className="card-head">
        <h2>
          <Icon name="pie" />
          Divisão da sua renda
        </h2>
        <span
          className={`tag ${isSuggestedBudget(draft) ? "suggested" : "custom"}`}
        >
          {isSuggestedBudget(draft) ? "Sugerida" : "Personalizada"}
        </span>
      </div>
      <p className="muted">
        Arraste para mudar. As outras partes se ajustam para fechar em 100%.
      </p>

      <div className="budget-track" aria-hidden="true">
        {BUDGET_PARTS.map(({ key }) => (
          <div
            key={key}
            className={`budget-seg budget-${key}`}
            style={{ width: `${draft[key]}%` }}
          />
        ))}
      </div>

      <div className="budget-parts">
        {BUDGET_PARTS.map(({ key, label }) => {
          const value = draft[key];
          const amount = formatBRL(Math.round((incomeCents * value) / 100));
          const change = (n) =>
            update(changeBudgetPart(dragStart.current ?? draft, key, n));
          return (
            <div key={key} className={`budget-part budget-${key} glow`}>
              <div className="budget-part-head">
                <span className="budget-icon">
                  <Icon name={PART_INFO[key].icon} size={20} />
                </span>
                <div>
                  <strong>{label}</strong>
                  <span className="muted small">{PART_INFO[key].hint}</span>
                </div>
              </div>
              <div className="budget-value">
                <div>
                  <strong>{value}%</strong>
                  {incomeCents > 0 && (
                    <span className="muted small">{amount} por mês</span>
                  )}
                </div>
                <div className="budget-steps">
                  <button
                    type="button"
                    aria-label={`Diminuir ${label}`}
                    disabled={value <= 0}
                    onClick={() => change(value - 1)}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    aria-label={`Aumentar ${label}`}
                    disabled={value >= 100}
                    onClick={() => change(value + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={value}
                aria-label={label}
                aria-valuetext={
                  incomeCents > 0 ? `${value}%, ${amount} por mês` : `${value}%`
                }
                style={{ "--value": `${value}%` }}
                onPointerDown={() => {
                  dragStart.current = draft;
                }}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onBlur={endDrag}
                onChange={(e) => change(Number(e.target.value))}
              />
            </div>
          );
        })}
      </div>

      <div className="budget-foot">
        <div
          className="budget-presets"
          role="group"
          aria-label="Divisões prontas"
        >
          {BUDGET_PRESETS.map((preset) => {
            const selected =
              formatBudget(preset.budget) === formatBudget(draft);
            return (
              <button
                key={preset.label}
                type="button"
                className={selected ? "selected" : ""}
                aria-pressed={selected}
                onClick={() => update(preset.budget)}
              >
                {preset.label} <span>{formatBudget(preset.budget)}</span>
              </button>
            );
          })}
        </div>
        <div className="budget-actions">
          <span className="positive small" role="status">
            {status}
          </span>
          {changed && (
            <>
              <button
                type="button"
                className="btn ghost small"
                disabled={pending}
                onClick={() => update(saved)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn primary small"
                disabled={pending}
                onClick={save}
              >
                {pending ? "Salvando..." : "Salvar divisão"}
              </button>
            </>
          )}
        </div>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

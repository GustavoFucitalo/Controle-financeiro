"use client";

import { useId, useSyncExternalStore } from "react";

const EVENT = "expense-group-change";
const storageKey = (recurrence) => `minimizado:${recurrence}`;

// Usado se o navegador não permitir guardar (ex.: armazenamento bloqueado).
const memory = new Map();

function readMinimized(recurrence) {
  try {
    return localStorage.getItem(storageKey(recurrence)) === "1";
  } catch {
    return memory.get(recurrence) ?? false;
  }
}

function saveMinimized(recurrence, minimized) {
  memory.set(recurrence, minimized);
  try {
    if (minimized) localStorage.setItem(storageKey(recurrence), "1");
    else localStorage.removeItem(storageKey(recurrence));
  } catch {
    // Sem armazenamento, a escolha vale até a página ser recarregada.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

/**
 * Grupo de gastos (fixos, parcelados ou avulsos) que pode ser minimizado. O
 * total continua visível, e a escolha fica guardada neste navegador.
 * `controls`: itens extras do cabeçalho, como a troca de mês.
 */
export default function ExpenseGroup({
  recurrence,
  title,
  summary,
  controls,
  children,
}) {
  const contentId = useId();
  const minimized = useSyncExternalStore(
    subscribe,
    () => readMinimized(recurrence),
    () => false,
  );

  return (
    <div className={`expense-group recurrence-${recurrence}`}>
      <div className="group-head">
        <h3>
          <button
            type="button"
            className="group-toggle"
            aria-expanded={!minimized}
            aria-controls={contentId}
            data-tip={minimized ? "Mostrar gastos" : "Minimizar"}
            onClick={() => saveMinimized(recurrence, !minimized)}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M6 9l6 6 6-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {title}
          </button>
        </h3>
        {controls}
        <span className="muted small">{summary}</span>
      </div>
      {/* Escondido, e não removido: uma edição em andamento não se perde. */}
      <div id={contentId} hidden={minimized}>
        {children}
      </div>
    </div>
  );
}

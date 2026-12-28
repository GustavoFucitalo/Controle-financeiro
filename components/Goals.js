"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import { GOAL_KINDS } from "@/models/goal-kinds.js";
import { centsToInput } from "@/models/money.js";
import GoalProgress from "./GoalProgress.js";

const EMPTY = { name: "", kind: "reserva", target: "", saved: "0,00" };

/** Lista de metas, com cadastro, edição e exclusão. */
export default function Goals({ goals }) {
  const [adding, setAdding] = useState(false);

  return (
    <section className="card">
      <div className="card-head">
        <h2>Suas metas</h2>
        {!adding && (
          <button
            type="button"
            className="btn primary"
            onClick={() => setAdding(true)}
          >
            Nova meta
          </button>
        )}
      </div>
      {adding && (
        <GoalForm
          initial={EMPTY}
          path="/api/v1/goals"
          method="POST"
          onDone={() => setAdding(false)}
        />
      )}
      {goals.length === 0 && !adding && (
        <p className="muted">
          Nenhuma meta ainda. Uma reserva de emergência costuma ser um bom
          começo.
        </p>
      )}
      <ul className="goal-list">
        {goals.map((goal) => (
          <GoalItem key={goal.id} goal={goal} />
        ))}
      </ul>
    </section>
  );
}

function GoalItem({ goal }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <li>
        <GoalForm
          initial={{
            name: goal.name,
            kind: goal.kind,
            target: centsToInput(goal.target_cents),
            saved: centsToInput(goal.saved_cents),
          }}
          path={`/api/v1/goals/${goal.id}`}
          method="PUT"
          removable
          onDone={() => setEditing(false)}
        />
      </li>
    );
  }
  return (
    <li className="glow">
      <GoalProgress goal={goal} />
      <button
        type="button"
        className="btn ghost small"
        aria-label={`Atualizar ${goal.name}`}
        onClick={() => setEditing(true)}
      >
        Atualizar
      </button>
    </li>
  );
}

function GoalForm({ initial, path, method, removable = false, onDone }) {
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
    if (confirm(`Excluir a meta "${initial.name}"?`))
      send({ method: "DELETE" });
  };
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    required: true,
  });

  return (
    <form className="goal-form" onSubmit={save}>
      <label>
        Nome
        <input
          placeholder="Ex.: Viagem em 2027"
          maxLength={80}
          {...field("name")}
        />
      </label>
      <label>
        Tipo
        <select {...field("kind")}>
          {Object.entries(GOAL_KINDS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Quanto quer juntar (R$)
        <input inputMode="decimal" placeholder="0,00" {...field("target")} />
      </label>
      <label>
        Quanto já juntou (R$)
        <input inputMode="decimal" placeholder="0,00" {...field("saved")} />
      </label>
      <div className="actions span-all">
        <button className="btn primary small" disabled={pending}>
          {pending ? "Salvando..." : "Salvar"}
        </button>
        <button type="button" className="btn ghost small" onClick={onDone}>
          Cancelar
        </button>
        {removable && (
          <button
            type="button"
            className="btn danger small"
            onClick={remove}
            disabled={pending}
          >
            Excluir
          </button>
        )}
      </div>
      {error && (
        <p className="error span-all" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

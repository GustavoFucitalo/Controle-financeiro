"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/api.js";

const EMPTY = { current_password: "", new_password: "", repeated: "" };

/** Troca de senha. `email` ajuda o gerenciador de senhas do navegador. */
export default function ChangePassword({ email }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaved(false);
    if (form.new_password !== form.repeated) {
      setError("As duas senhas novas estão diferentes.");
      return;
    }
    setPending(true);
    try {
      const { current_password, new_password } = form;
      await apiRequest("/api/v1/user/password", {
        method: "PATCH",
        body: { current_password, new_password },
      });
      setForm(EMPTY);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  const field = (name, label, autoComplete, minLength) => (
    <label>
      {label}
      <input
        type="password"
        autoComplete={autoComplete}
        value={form[name]}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })}
        minLength={minLength}
        maxLength={72}
        required
      />
    </label>
  );

  return (
    <form className="account-form" onSubmit={handleSubmit}>
      <input
        type="text"
        autoComplete="username"
        value={email}
        readOnly
        hidden
      />
      {field("current_password", "Senha atual", "current-password")}
      {field(
        "new_password",
        "Senha nova (pelo menos 8 caracteres)",
        "new-password",
        8,
      )}
      {field("repeated", "Repita a senha nova", "new-password", 8)}
      <div className="actions">
        <button className="btn primary" disabled={pending}>
          {pending ? "Salvando..." : "Trocar senha"}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="success" role="status">
          Senha trocada. Os outros aparelhos foram desconectados.
        </p>
      )}
    </form>
  );
}

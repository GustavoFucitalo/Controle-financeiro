"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/api.js";

/** Apagar a conta: abre uma confirmação que pede a senha. */
export default function DeleteAccount() {
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function cancel() {
    setConfirming(false);
    setPassword("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await apiRequest("/api/v1/user", {
        method: "DELETE",
        body: { password },
      });
      // Carrega a página do zero: nada da conta fica na memória do navegador.
      window.location.replace("/conta-apagada");
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        className="btn danger"
        onClick={() => setConfirming(true)}
      >
        Apagar minha conta
      </button>
    );
  }

  return (
    <form className="delete-account" onSubmit={handleSubmit}>
      <label>
        Digite sua senha para confirmar
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          required
        />
      </label>
      <div className="actions">
        <button className="btn danger-solid" disabled={pending}>
          {pending ? "Apagando..." : "Apagar conta"}
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={cancel}
          disabled={pending}
        >
          Cancelar
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";

/** Edição de nome e e-mail. A senha só é pedida se o e-mail mudar. */
export default function EditProfile({ name, email }) {
  const router = useRouter();
  const [form, setForm] = useState({ name, email, password: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  const emailChanged = form.email.trim().toLowerCase() !== email;
  const changed = emailChanged || form.name.trim() !== name;

  function update(field, value) {
    setForm({ ...form, [field]: value });
    setSaved(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const updated = await apiRequest("/api/v1/user/profile", {
        method: "PATCH",
        body: {
          name: form.name,
          email: form.email,
          password: emailChanged ? form.password : undefined,
        },
      });
      setForm({ name: updated.name, email: updated.email, password: "" });
      setSaved(true);
      // Atualiza o nome no topo da página.
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="account-form" onSubmit={handleSubmit}>
      <label>
        Nome
        <input
          name="name"
          autoComplete="name"
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          minLength={2}
          maxLength={80}
          required
        />
      </label>
      <label>
        E-mail
        <input
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => update("email", e.target.value)}
          maxLength={254}
          required
        />
      </label>
      {emailChanged && (
        <label>
          Sua senha, para confirmar o novo e-mail
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            required
          />
        </label>
      )}
      <div className="actions">
        <button className="btn primary" disabled={pending || !changed}>
          {pending ? "Salvando..." : "Salvar"}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="success" role="status">
          Dados atualizados.
        </p>
      )}
    </form>
  );
}

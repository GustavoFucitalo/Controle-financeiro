"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { apiRequest } from "@/lib/api.js";
import Logo from "./Logo.js";
import SessionNotice from "./SessionNotice.js";

export default function AuthForm({ mode }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const isSignup = mode === "cadastro";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = Object.fromEntries(new FormData(event.currentTarget));

    try {
      await apiRequest(isSignup ? "/api/v1/users" : "/api/v1/sessions", {
        method: "POST",
        body: form,
      });
      router.replace("/painel");
      router.refresh();
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  }

  return (
    <form className="card auth-card" onSubmit={handleSubmit}>
      <Logo />
      <h1>{isSignup ? "Criar conta" : "Entrar"}</h1>
      <p className="muted">
        {isSignup
          ? "Comece a organizar seu dinheiro em poucos minutos."
          : "Bem-vindo de volta! Acesse seu controle financeiro."}
      </p>
      {!isSignup && (
        <Suspense>
          <SessionNotice />
        </Suspense>
      )}

      {isSignup && (
        <label>
          Nome
          <input
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={80}
          />
        </label>
      )}
      <label>
        E-mail
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Senha
        <input
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
          minLength={8}
          maxLength={72}
        />
      </label>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <button className="btn primary" disabled={pending}>
        {pending ? "Aguarde..." : isSignup ? "Criar conta" : "Entrar"}
      </button>

      {isSignup && (
        <p className="muted small center">
          Veja <Link href="/privacidade">como cuidamos dos seus dados</Link>.
        </p>
      )}
      <p className="muted center">
        {isSignup ? (
          <>
            Já tem conta? <Link href="/login">Entrar</Link>
          </>
        ) : (
          <>
            Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
          </>
        )}
      </p>
    </form>
  );
}

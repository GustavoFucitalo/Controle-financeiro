"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/api.js";

/** Menu do usuário no topo da página: nome, atalhos e sair. */
export default function UserMenu({ name }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  // Fecha ao clicar fora ou com Esc.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function logout() {
    await apiRequest("/api/v1/sessions", { method: "DELETE" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  const close = () => setOpen(false);

  return (
    <div className="user-menu" ref={menuRef}>
      <span className="muted user-name">
        <span className="greeting">Olá, </span>
        {name}
      </span>
      <button
        ref={buttonRef}
        type="button"
        className="btn ghost menu-button"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        aria-expanded={open}
        aria-controls="user-menu-options"
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <nav
        id="user-menu-options"
        className="menu-options"
        aria-label="Menu do usuário"
        hidden={!open}
      >
        <Link href="/painel" onClick={close}>
          Painel
        </Link>
        <Link href="/conta" onClick={close}>
          Minha conta
        </Link>
        <Link href="/privacidade" onClick={close}>
          Privacidade
        </Link>
        <button type="button" onClick={logout}>
          Sair
        </button>
      </nav>
    </div>
  );
}

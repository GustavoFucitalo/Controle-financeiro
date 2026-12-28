"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";
import Icon from "./Icon.js";
import Logo from "./Logo.js";

/** `main`: aparece na barra de baixo no celular; o resto fica em "Mais". */
const PAGES = [
  { href: "/painel", label: "Início", icon: "home", main: true },
  {
    href: "/painel/transacoes",
    label: "Transações",
    icon: "swap",
    main: true,
  },
  { href: "/painel/categorias", label: "Categorias", icon: "tag" },
  { href: "/painel/orcamento", label: "Orçamento", icon: "pie", main: true },
  { href: "/painel/metas", label: "Metas", icon: "target", main: true },
  { href: "/painel/relatorios", label: "Relatórios", icon: "chart" },
  { href: "/conta", label: "Configurações", icon: "gear" },
];

/** Menu das páginas de quem está logado: lateral, ou embaixo no celular. */
export default function Sidebar() {
  const pathname = usePathname();
  const month = useSearchParams().get("mes");
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await apiRequest("/api/v1/sessions", { method: "DELETE" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  const link = ({ href, label, icon }) => (
    <Link
      key={href}
      // O mês escolhido continua valendo nas outras páginas do painel.
      href={
        month && href !== "/conta"
          ? `${href}?mes=${encodeURIComponent(month)}`
          : href
      }
      className="nav-item"
      aria-current={pathname === href ? "page" : undefined}
      onClick={() => setOpen(false)}
    >
      <Icon name={icon} />
      {label}
    </Link>
  );
  const logoutButton = (
    <button type="button" className="nav-item" onClick={logout}>
      <Icon name="logout" />
      Sair
    </button>
  );
  const extras = PAGES.filter((p) => !p.main);

  return (
    <>
      <aside className="sidebar">
        <Logo />
        <nav aria-label="Páginas">
          {PAGES.map(link)}
          {logoutButton}
        </nav>
        <p className="sidebar-quote">
          <Icon name="trend" size={28} />
          Disciplina hoje,
          <br />
          liberdade amanhã.
        </p>
      </aside>

      <nav
        className="bottom-nav"
        aria-label="Páginas"
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        <div className="bottom-more" id="bottom-more" hidden={!open}>
          {extras.map(link)}
          {logoutButton}
        </div>
        {PAGES.filter((p) => p.main).map(link)}
        <button
          type="button"
          className={`nav-item ${extras.some((p) => p.href === pathname) ? "current" : ""}`}
          aria-expanded={open}
          aria-controls="bottom-more"
          onClick={() => setOpen(!open)}
        >
          <Icon name="more" />
          Mais
        </button>
      </nav>
    </>
  );
}

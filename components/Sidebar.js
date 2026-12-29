"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { apiRequest } from "@/lib/api.js";
import {
  isMenuCollapsed,
  setMenuCollapsed,
  subscribeToMenu,
} from "@/lib/menu.js";
import Icon from "./Icon.js";
import InstallButton from "./InstallButton.js";
import Logo from "./Logo.js";
import useDropdown from "./useDropdown.js";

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
];
const SETTINGS = { href: "/conta", label: "Configurações", icon: "gear" };

/** Ícone que pulsa enquanto a página clicada não chega (conexão lenta). */
function NavIcon({ name }) {
  const { pending } = useLinkStatus();
  return (
    <span className={pending ? "nav-icon pending" : "nav-icon"}>
      <Icon name={name} />
    </span>
  );
}

/** Menu das páginas de quem está logado: lateral, ou embaixo no celular. */
export default function Sidebar({ userName }) {
  const pathname = usePathname();
  const month = useSearchParams().get("mes");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const { ref: userMenuRef, close: closeUserMenu } = useDropdown();
  const collapsed = useSyncExternalStore(
    subscribeToMenu,
    isMenuCollapsed,
    () => false,
  );
  // Sem o nome à vista, ele aparece ao passar o mouse no ícone.
  const hint = (label) => (collapsed ? label : undefined);

  async function logout() {
    setLogoutError("");
    try {
      await apiRequest("/api/v1/sessions", { method: "DELETE" });
    } catch (err) {
      // Sem resposta do servidor, a sessão continua aberta: é preciso avisar.
      setLogoutError(`Você ainda não saiu. ${err.message}`);
      return;
    }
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
      data-tip={hint(label)}
      aria-current={pathname === href ? "page" : undefined}
      onClick={() => {
        setOpen(false);
        closeUserMenu();
      }}
    >
      <NavIcon name={icon} />
      <span className="nav-label">{label}</span>
    </Link>
  );
  const logoutButton = (
    <>
      <button type="button" className="nav-item" onClick={logout}>
        <Icon name="logout" />
        <span className="nav-label">Sair</span>
      </button>
      {logoutError && (
        <p className="error logout-error" role="alert">
          {logoutError}
        </p>
      )}
    </>
  );
  const extras = [...PAGES.filter((p) => !p.main), SETTINGS];

  return (
    <>
      <aside className="sidebar">
        <Logo />
        <nav aria-label="Páginas">{PAGES.map(link)}</nav>
        <details className="user-menu" ref={userMenuRef}>
          <summary
            className={`nav-item ${pathname === SETTINGS.href ? "current" : ""}`}
            data-tip={hint(userName)}
          >
            <Icon name="user" />
            <span className="visually-hidden">Conta de </span>
            <span className="nav-label">{userName}</span>
          </summary>
          <div className="user-menu-list">
            {link(SETTINGS)}
            <InstallButton className="nav-item" />
            {logoutButton}
          </div>
        </details>
        <button
          type="button"
          className="nav-item menu-toggle"
          data-tip={hint("Abrir menu")}
          onClick={() => setMenuCollapsed(!collapsed)}
        >
          <Icon name="panel" />
          <span className="nav-label">
            {collapsed ? "Abrir menu" : "Recolher"}
          </span>
        </button>
      </aside>

      <nav
        className="bottom-nav"
        aria-label="Páginas"
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        <div className="bottom-more" id="bottom-more" hidden={!open}>
          {extras.map(link)}
          <InstallButton className="nav-item" />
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

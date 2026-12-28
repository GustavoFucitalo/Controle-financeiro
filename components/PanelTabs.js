import Link from "next/link";

export const PANEL_TABS = [
  { key: "resumo", label: "Resumo" },
  { key: "gastos", label: "Gastos" },
  { key: "planejar", label: "Planejar" },
];

/** Partes do painel. A aba fica no endereço: `/painel?aba=gastos`. */
export default function PanelTabs({ current }) {
  return (
    <nav className="panel-tabs" aria-label="Partes do painel">
      {PANEL_TABS.map(({ key, label }) => (
        <Link
          key={key}
          href={key === "resumo" ? "/painel" : `/painel?aba=${key}`}
          aria-current={key === current ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

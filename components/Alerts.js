"use client";

import Link from "next/link";
import Icon from "./Icon.js";
import useDropdown from "./useDropdown.js";

/** Sino com o que merece atenção. O ponto só aparece se houver algum aviso. */
export default function Alerts({ alerts }) {
  const { ref, close } = useDropdown();

  return (
    <details className="alerts" ref={ref}>
      <summary
        aria-label={
          alerts.length > 0 ? `Avisos (${alerts.length})` : "Avisos: nenhum"
        }
      >
        <Icon name="bell" size={26} />
        {alerts.length > 0 && <span className="alerts-dot" />}
      </summary>
      <div className="alerts-list">
        {alerts.length === 0 && (
          <p className="muted">Tudo certo por aqui. Nenhum aviso.</p>
        )}
        {alerts.map((a) => (
          <Link key={a.title} href={a.href} onClick={close}>
            <strong>{a.title}</strong>
            <span className="muted small">{a.detail}</span>
          </Link>
        ))}
      </div>
    </details>
  );
}

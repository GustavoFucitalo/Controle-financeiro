"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import Icon from "./Icon.js";

/** Sino com o que merece atenção. O ponto só aparece se houver algum aviso. */
export default function Alerts({ alerts }) {
  const ref = useRef(null);

  // Fecha ao clicar fora ou com Esc.
  useEffect(() => {
    const close = () => ref.current?.removeAttribute("open");
    const onPointerDown = (e) => {
      if (!ref.current?.contains(e.target)) close();
    };
    const onKeyDown = (e) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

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
          <Link
            key={a.title}
            href={a.href}
            onClick={() => ref.current?.removeAttribute("open")}
          >
            <strong>{a.title}</strong>
            <span className="muted small">{a.detail}</span>
          </Link>
        ))}
      </div>
    </details>
  );
}

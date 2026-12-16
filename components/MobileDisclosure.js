"use client";

import { useId, useState } from "react";

/**
 * No celular, o conteúdo começa recolhido e abre pelo botão. Em telas maiores o
 * botão some e o conteúdo fica sempre visível (ver .mobile-disclosure no CSS).
 */
export default function MobileDisclosure({ label, children }) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  return (
    <div className="mobile-disclosure">
      <button
        type="button"
        className="btn ghost"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen(!open)}
      >
        {open ? "Esconder" : "Ver"} {label}
      </button>
      <div
        id={contentId}
        className={`disclosure-content ${open ? "" : "collapsed"}`}
      >
        {children}
      </div>
    </div>
  );
}

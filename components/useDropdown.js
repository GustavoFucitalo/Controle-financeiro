"use client";

import { useEffect, useRef } from "react";

const close = (ref) => ref.current?.removeAttribute("open");

/** Para um <details> que abre uma lista: fecha ao clicar fora ou com Esc. */
export default function useDropdown() {
  const ref = useRef(null);

  useEffect(() => {
    const onPointerDown = (e) => {
      if (!ref.current?.contains(e.target)) close(ref);
    };
    const onKeyDown = (e) => {
      if (e.key !== "Escape" || !ref.current?.open) return;
      // O foco volta para o botão, em vez de se perder com a lista.
      if (ref.current.contains(document.activeElement)) {
        ref.current.querySelector("summary").focus();
      }
      close(ref);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return { ref, close: () => close(ref) };
}

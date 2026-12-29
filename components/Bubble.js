"use client";

import { useEffect, useRef } from "react";

const GAP = 8;

/**
 * O balão do app, no lugar dos que o navegador desenha: o aviso de campo
 * inválido, em qualquer formulário, e a dica de quem tem `data-tip`.
 */
export default function Bubble() {
  const ref = useRef(null);

  useEffect(() => {
    const bubble = ref.current;
    if (!bubble.showPopover) return; // Navegador antigo: fica o balão dele.
    let field = null;

    function hide() {
      field = null;
      if (bubble.matches(":popover-open")) bubble.hidePopover();
    }

    function show(text, target, { error = false, point } = {}) {
      bubble.textContent = text;
      bubble.classList.toggle("error", error);
      bubble.setAttribute("role", error ? "alert" : "tooltip");
      // Reabre para ficar por cima de outra janela que esteja aberta.
      if (bubble.matches(":popover-open")) bubble.hidePopover();
      bubble.showPopover();

      const box = target.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = bubble;
      let left = box.left;
      let top = box.bottom + GAP;
      if (point) {
        left = point.x + GAP;
        top = point.y + GAP * 2;
      } else if (target.closest(".sidebar")) {
        left = box.right + GAP;
        top = box.top + (box.height - height) / 2;
      }
      if (top + height > innerHeight)
        top = (point?.y ?? box.top) - height - GAP;
      left = Math.max(GAP, Math.min(left, innerWidth - width - GAP));
      bubble.style.left = `${left}px`;
      bubble.style.top = `${Math.max(GAP, top)}px`;
    }

    function onInvalid(event) {
      event.preventDefault();
      // O navegador avisa todos os campos de uma vez: vale o primeiro.
      if (field) return;
      const { target } = event;
      // Antes de guardar o campo: a troca de foco fecha o balão anterior.
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "nearest" });
      field = target;
      // Depois da rolagem, para o balão nascer no lugar certo.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (field === target)
            show(target.validationMessage, target, { error: true });
        }),
      );
    }

    function onTip(event) {
      if (field || event.pointerType === "touch") return;
      const target = event.target.closest?.("[data-tip]");
      if (!target) return hide();
      if (event.type === "focusin" && !target.matches(":focus-visible")) return;
      const inChart = target.ownerSVGElement && event.type !== "focusin";
      show(target.dataset.tip, target, {
        point: inChart ? { x: event.clientX, y: event.clientY } : undefined,
      });
    }

    const onKey = (event) => event.key === "Escape" && hide();
    const listeners = [
      ["invalid", onInvalid],
      ["input", hide],
      ["focusout", hide],
      ["pointerdown", hide],
      ["pointerover", onTip],
      ["focusin", onTip],
      ["keydown", onKey],
    ];
    for (const [type, fn] of listeners)
      document.addEventListener(type, fn, true);
    const onScroll = () => {
      if (!field) hide();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", hide);
    return () => {
      for (const [type, fn] of listeners) {
        document.removeEventListener(type, fn, true);
      }
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", hide);
    };
  }, []);

  return <div ref={ref} className="bubble" popover="manual" />;
}

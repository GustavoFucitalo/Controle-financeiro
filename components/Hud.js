"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { TIME_ZONE } from "@/models/dates.js";

const clock = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function subscribe(onChange) {
  const timer = setInterval(onChange, 1000);
  return () => clearInterval(timer);
}

/** Linha de sistema: a página aberta e o relógio. Só enfeite, sem dado novo. */
export default function Hud() {
  const pathname = usePathname();
  // O servidor não sabe a hora em que a página vai aparecer: começa vazio.
  const now = useSyncExternalStore(
    subscribe,
    () => clock.format(new Date()).replace(", ", " · "),
    () => "",
  );
  return (
    <div className="hud" aria-hidden="true">
      <span className="hud-path">finance:{pathname}</span>
      <span>{now}</span>
    </div>
  );
}

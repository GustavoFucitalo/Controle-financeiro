"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toLocalISODate } from "@/models/dates.js";

/**
 * App deixado aberto de um dia para o outro: ao voltar, busca os dados de novo.
 * Sem isso, o "hoje" da página seria ontem, e não daria para lançar um gasto de
 * hoje. `today`: o dia em que a página foi montada.
 */
export default function DayRefresh({ today }) {
  const router = useRouter();
  useEffect(() => {
    const check = () => {
      if (!document.hidden && toLocalISODate() !== today) router.refresh();
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [router, today]);
  return null;
}

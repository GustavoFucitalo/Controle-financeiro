"use client";

import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { formatMonthBR } from "@/models/dates.js";
import Icon from "./Icon.js";

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

/** Escolhe o mês da página, guardado no endereço (`?mes=AAAA-MM`). */
export default function MonthPicker({ month, months }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  // Mostra o mês escolhido na hora, sem esperar os dados dele.
  const [shown, setShown] = useOptimistic(month);

  return (
    <label className="month-picker" aria-busy={pending}>
      <Icon name="calendar" />
      <span className="visually-hidden">Mês</span>
      <select
        value={shown}
        onChange={(e) => {
          const next = e.target.value;
          startTransition(() => {
            setShown(next);
            router.push(`${pathname}?mes=${next}`, { scroll: false });
          });
        }}
      >
        {months.map((m) => (
          <option key={m} value={m}>
            {capitalize(formatMonthBR(m))}
          </option>
        ))}
      </select>
    </label>
  );
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { formatMonthBR } from "@/models/dates.js";
import Icon from "./Icon.js";

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

/** Escolhe o mês da página, guardado no endereço (`?mes=AAAA-MM`). */
export default function MonthPicker({ month, months }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <label className="month-picker" aria-busy={pending}>
      <Icon name="calendar" />
      <span className="visually-hidden">Mês</span>
      <select
        value={month}
        onChange={(e) => {
          const next = e.target.value;
          startTransition(() =>
            router.push(`${pathname}?mes=${next}`, { scroll: false }),
          );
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

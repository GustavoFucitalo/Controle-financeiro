"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api.js";

export default function IncomeForm({ initialValue }) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setPending(true);
    setMessage({ type: "", text: "" });
    try {
      await apiRequest("/api/v1/user", {
        method: "PATCH",
        body: { monthly_income: value },
      });
      setMessage({ type: "success", text: "Renda atualizada!" });
      router.refresh();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit}>
      <label className="grow">
        Renda fixa mensal, líquida (R$)
        <input
          inputMode="decimal"
          placeholder="Ex.: 3.500,00"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required
        />
      </label>
      <button className="btn primary" disabled={pending}>
        {pending ? "Salvando..." : "Salvar"}
      </button>
      {message.text && (
        <p
          className={message.type}
          role={message.type === "error" ? "alert" : "status"}
        >
          {message.text}
        </p>
      )}
    </form>
  );
}

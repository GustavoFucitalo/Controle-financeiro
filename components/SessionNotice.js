"use client";

import { useSearchParams } from "next/navigation";

/** Explica por que a pessoa caiu no login. Use dentro de <Suspense>. */
export default function SessionNotice() {
  if (useSearchParams().get("sessao") !== "expirada") return null;
  return (
    <p className="warning" role="status">
      Entre na sua conta para continuar.
    </p>
  );
}

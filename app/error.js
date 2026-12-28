"use client";

import Notice from "@/components/Notice.js";

/** Erro ao montar uma página (ex.: banco fora do ar). */
export default function ErrorPage({ retry }) {
  return (
    <Notice
      title="Não foi possível abrir a página"
      text="Seus dados estão guardados. Aguarde um instante e tente de novo."
    >
      <button type="button" className="btn primary" onClick={() => retry()}>
        Tentar de novo
      </button>
    </Notice>
  );
}

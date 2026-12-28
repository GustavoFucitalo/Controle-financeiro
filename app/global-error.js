"use client";

import Notice from "@/components/Notice.js";
import "./globals.css";

/** Erro na própria estrutura do app: substitui o app/layout.js. */
export default function GlobalError() {
  return (
    <html lang="pt-BR">
      <body>
        <title>Erro · Fucítalo Finance</title>
        <Notice
          title="Algo deu errado"
          text="Seus dados estão guardados. Aguarde um instante e tente de novo."
        >
          <button
            type="button"
            className="btn primary"
            onClick={() => window.location.reload()}
          >
            Tentar de novo
          </button>
        </Notice>
      </body>
    </html>
  );
}

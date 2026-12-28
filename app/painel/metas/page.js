import { Suspense } from "react";
import AppShell from "@/components/AppShell.js";
import Goals from "@/components/Goals.js";
import Investments, { InvestmentsLoading } from "@/components/Investments.js";
import { formatMonthBR } from "@/models/dates.js";
import { formatBRL } from "@/models/money.js";
import { loadPanel } from "../load.js";

export const metadata = { title: "Metas" };

export default async function MetasPage({ searchParams }) {
  const panel = await loadPanel(searchParams);
  const { analysis, goals } = panel;
  const { months, targetCents } = analysis.emergency;

  return (
    <AppShell
      title="Metas"
      subtitle="O que você quer conquistar e quanto falta."
      panel={panel}
      className="wide-even"
    >
      <Goals goals={goals} />

      <section className="card">
        <h2>Guardar e investir</h2>
        <p className="muted">
          {targetCents > 0 &&
            `Uma referência para a reserva de emergência são ${months} meses de gastos essenciais: ${formatBRL(targetCents)}. `}
          Veja opções de baixo risco, com as taxas de hoje e uma simulação de 12
          meses.
        </p>
        <details className="disclosure more">
          <summary className="btn ghost">Ver taxas e sugestões</summary>
          {/* As taxas vêm de outro serviço: o resto da página não espera. */}
          <Suspense fallback={<InvestmentsLoading />}>
            <Investments
              analysis={analysis}
              monthLabel={formatMonthBR(analysis.month)}
            />
          </Suspense>
        </details>
      </section>
    </AppShell>
  );
}

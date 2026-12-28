import AppShell from "@/components/AppShell.js";
import BudgetPlan from "@/components/BudgetPlan.js";
import { loadPanel } from "../load.js";

export const metadata = { title: "Orçamento" };

export default async function OrcamentoPage({ searchParams }) {
  const panel = await loadPanel(searchParams);
  return (
    <AppShell
      title="Orçamento"
      subtitle="Seus gastos comparados à divisão da renda que você escolheu."
      panel={panel}
    >
      <BudgetPlan analysis={panel.analysis} />
    </AppShell>
  );
}

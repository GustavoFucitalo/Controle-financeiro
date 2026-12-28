import AppShell from "@/components/AppShell.js";
import BudgetPlan from "@/components/BudgetPlan.js";
import BudgetSplit from "@/components/BudgetSplit.js";
import { loadPanel } from "../load.js";

export const metadata = { title: "Orçamento" };

export default async function OrcamentoPage({ searchParams }) {
  const panel = await loadPanel(searchParams);
  return (
    <AppShell
      title="Orçamento"
      subtitle="Escolha como dividir sua renda e compare com seus gastos."
      panel={panel}
    >
      <BudgetSplit
        budget={panel.analysis.targets}
        incomeCents={panel.analysis.incomeCents}
      />
      <BudgetPlan analysis={panel.analysis} />
    </AppShell>
  );
}

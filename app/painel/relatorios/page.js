import AppShell from "@/components/AppShell.js";
import Projection from "@/components/Projection.js";
import SpendingTrend from "@/components/SpendingTrend.js";
import { buildSpendingTrends } from "@/models/trend.js";
import { loadPanel } from "../load.js";

export const metadata = { title: "Relatórios" };

export default async function RelatoriosPage({ searchParams }) {
  const panel = await loadPanel(searchParams);
  return (
    // Os dois relatórios partem de hoje: não há mês para escolher.
    <AppShell
      title="Relatórios"
      subtitle="Como você chegou até aqui e o que vem pela frente."
      panel={panel}
      className="wide-even"
      showMonth={false}
    >
      <Projection projection={panel.projection} />
      <SpendingTrend trends={buildSpendingTrends(panel.history)} />
    </AppShell>
  );
}

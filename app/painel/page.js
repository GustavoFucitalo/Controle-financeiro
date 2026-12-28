import Link from "next/link";
import AppShell from "@/components/AppShell.js";
import CardBill from "@/components/CardBill.js";
import CategoryDonut from "@/components/CategoryDonut.js";
import FlowChart from "@/components/FlowChart.js";
import GoalProgress from "@/components/GoalProgress.js";
import Icon from "@/components/Icon.js";
import RecentExpenses from "@/components/RecentExpenses.js";
import StatCard from "@/components/StatCard.js";
import StatusCard from "@/components/StatusCard.js";
import { buildCardBill } from "@/models/card-bill.js";
import { formatBRL } from "@/models/money.js";
import { changePercent } from "@/models/monthly.js";
import { loadPanel } from "./load.js";

export const metadata = { title: "Início" };

/** Quantas metas aparecem no Início. */
const SHOWN_GOALS = 2;

export default async function InicioPage({ searchParams }) {
  const panel = await loadPanel(searchParams);
  const { analysis, previous, series, goals, currentMonth } = panel;
  const bill = buildCardBill({ expenses: panel.active, analysis });

  return (
    <AppShell
      title={`Olá, ${panel.user.name.split(" ")[0]}!`}
      subtitle={
        analysis.month > currentMonth
          ? "Previsão do próximo mês, com o que já está lançado."
          : "Aqui está um resumo das suas finanças."
      }
      panel={panel}
    >
      <div className="stats">
        <StatCard
          tone="green"
          icon="wallet"
          label="Saldo do mês"
          value={formatBRL(analysis.balanceCents)}
          negative={analysis.balanceCents < 0}
          change={balanceChange(analysis, previous)}
        />
        <StatCard
          tone="red"
          icon="down"
          label="Total de despesas"
          value={formatBRL(analysis.totalCents)}
          change={percentChange(analysis.totalCents, previous.totalCents, {
            upIsGood: false,
          })}
        />
        <StatCard
          tone="blue"
          icon="up"
          label="Total de receitas"
          value={formatBRL(analysis.incomeCents)}
          change={percentChange(analysis.incomeCents, previous.incomeCents, {
            upIsGood: true,
          })}
        />
      </div>

      {bill && <CardBill bill={bill} />}

      <div className="home-charts">
        <FlowChart series={series} month={analysis.month} />
        <CategoryDonut analysis={analysis} />
      </div>

      <div className="home-bottom">
        <section className="card">
          <div className="card-head">
            <h2>
              <Icon name="target" />
              Suas metas
            </h2>
            <Link className="more-link" href="/painel/metas">
              {goals.length > 0 ? "Ver todas →" : "Criar meta →"}
            </Link>
          </div>
          {goals.length === 0 && (
            <p className="muted">
              Dê um nome ao que você quer juntar e acompanhe por aqui.
            </p>
          )}
          <div className="goal-stack">
            {goals.slice(0, SHOWN_GOALS).map((g) => (
              <GoalProgress key={g.id} goal={g} glow />
            ))}
          </div>
        </section>
        <RecentExpenses expenses={panel.active} today={panel.today} />
        <StatusCard analysis={analysis} projection={panel.projection} />
      </div>
    </AppShell>
  );
}

function percentChange(current, previous, { upIsGood }) {
  const percent = changePercent(current, previous);
  if (!percent) return null;
  const up = percent > 0;
  const text = Math.abs(percent).toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  });
  return { up, good: up === upIsGood, text: `${text}%` };
}

/** Em reais: o saldo pode ser negativo, e aí a porcentagem não diz nada. */
function balanceChange(current, previous) {
  const diff = current.balanceCents - previous.balanceCents;
  if (diff === 0 || previous.totalCents === 0) return null;
  return { up: diff > 0, good: diff > 0, text: formatBRL(Math.abs(diff)) };
}

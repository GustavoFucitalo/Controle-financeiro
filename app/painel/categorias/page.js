import AppShell from "@/components/AppShell.js";
import CategoryDonut from "@/components/CategoryDonut.js";
import { CategoryIcon } from "@/components/Icon.js";
import { categorySlices } from "@/lib/chart.js";
import { formatBRL } from "@/models/money.js";
import { loadPanel } from "../load.js";

export const metadata = { title: "Categorias" };

export default async function CategoriasPage({ searchParams }) {
  const panel = await loadPanel(searchParams);
  const { byCategory, totalCents, incomeCents } = panel.analysis;
  // A mesma cor da fatia no gráfico; as menores ficam na de "Outros".
  const colors = Object.fromEntries(
    categorySlices(byCategory, totalCents).map((s) => [s.key, s.color]),
  );

  return (
    <AppShell
      title="Categorias"
      subtitle="Para onde vai o seu dinheiro."
      panel={panel}
    >
      <div className="category-page">
        <CategoryDonut analysis={panel.analysis} showAmounts />
        <section className="card">
          <div className="card-head">
            <h2>Comparado à sua renda</h2>
          </div>
          <p className="muted">
            {incomeCents > 0
              ? "A marca em cada barra é uma referência usual, não uma regra."
              : "Informe sua renda em Transações para comparar."}
          </p>
          <ul className="category-list">
            {byCategory.map((c) => (
              <li
                key={c.key}
                className="glow"
                style={{ "--glow": colors[c.key] ?? "var(--cat-other)" }}
              >
                <CategoryIcon category={c.key} />
                <div>
                  <div className="bar-head">
                    <strong>{c.label}</strong>
                    <span>{formatBRL(c.amountCents)}</span>
                  </div>
                  {incomeCents > 0 && (
                    <>
                      <div className="bar-track">
                        <div
                          className={`bar-fill ${c.excessCents > 0 ? "bad" : "ok"}`}
                          style={{ width: `${Math.min(c.percent, 100)}%` }}
                        />
                        <div
                          className="bar-target"
                          style={{ left: `${c.limitPercent}%` }}
                        />
                      </div>
                      <span className="small muted">
                        {c.percent.toFixed(1).replace(".", ",")}% da renda ·{" "}
                        <span className={c.excessCents > 0 ? "negative" : ""}>
                          {c.excessCents > 0 ? "acima de" : "até"}{" "}
                          {c.limitPercent}%
                        </span>
                      </span>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}

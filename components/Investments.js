import { buildInvestmentPlan } from "@/models/investments.js";
import { getMarketRates } from "@/models/market.js";
import { formatBRL } from "@/models/money.js";

/** Taxas do Banco Central e sugestões. Use dentro de <Suspense>. */
export default async function Investments({ analysis, monthLabel }) {
  const rates = await getMarketRates();
  const plan = buildInvestmentPlan({ analysis, rates });

  return (
    <>
      <div className="rates">
        {["selic", "cdi", "ipca12m", "poupanca"].map((key) =>
          rates[key]?.value != null ? (
            <div key={key} className="rate">
              <span className="label">{rates[key].label}</span>
              <strong>
                {rates[key].value.toLocaleString("pt-BR", {
                  maximumFractionDigits: 2,
                })}
                % a.a.
              </strong>
              <span className="muted small">em {rates[key].date}</span>
            </div>
          ) : null,
        )}
      </div>
      {!plan.ratesAvailable && (
        <p className="warning">
          Não foi possível consultar as taxas do Banco Central agora. As
          sugestões abaixo continuam válidas; as simulações aparecem assim que
          as taxas voltarem.
        </p>
      )}

      <ol className="steps">
        {plan.steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      {analysis.emergency.monthsToReach && (
        <p className="muted">
          Guardando todo mês a sobra de {monthLabel} (
          {formatBRL(analysis.balanceCents)}), sua reserva fica pronta em cerca
          de <strong>{analysis.emergency.monthsToReach} meses</strong>.
        </p>
      )}

      <div className="products">
        {plan.products.map((p) => (
          <article key={p.key} className="product">
            <header>
              <strong>{p.name}</strong>
              <span className="tag">{p.goal}</span>
            </header>
            <p className="rate-label">{p.rateLabel}</p>
            <dl>
              <dt>Risco</dt>
              <dd>{p.risk}</dd>
              <dt>Garantia</dt>
              <dd>{p.guarantee}</dd>
              <dt>Liquidez</dt>
              <dd>{p.liquidity}</dd>
            </dl>
            <p className="muted small">{p.note}</p>
            {p.link && (
              <a
                href={p.link}
                target="_blank"
                rel="noopener noreferrer"
                className="small"
              >
                Saiba mais ↗
              </a>
            )}
          </article>
        ))}
      </div>

      {plan.simulations.length > 0 && (
        <>
          <h3>
            Simulação: investindo {formatBRL(plan.monthlyCents)} por mês durante
            12 meses
          </h3>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Aplicação</th>
                  <th>Total investido</th>
                  <th>Valor líquido*</th>
                  <th>Rendimento líquido</th>
                </tr>
              </thead>
              <tbody>
                {plan.simulations.map((s) => (
                  <tr key={s.key}>
                    <td>{s.name}</td>
                    <td>{formatBRL(s.investedCents)}</td>
                    <td>{formatBRL(s.netCents)}</td>
                    <td className="positive">+ {formatBRL(s.netGainCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">
            * Estimativa com as taxas atuais mantidas constantes, já descontado
            o IR regressivo (exceto LCI/LCA e poupança, isentas). Rentabilidade
            passada não garante rentabilidade futura.
          </p>
        </>
      )}

      <p className="disclaimer">
        Conteúdo educativo, não é recomendação individual de investimento. Antes
        de investir, confira as condições na sua corretora ou banco e, se
        precisar, procure um profissional certificado. Fonte das taxas:{" "}
        {rates.source}.
      </p>
    </>
  );
}

export function InvestmentsLoading() {
  return (
    <p className="muted investments-loading" role="status">
      Consultando as taxas do Banco Central...
    </p>
  );
}

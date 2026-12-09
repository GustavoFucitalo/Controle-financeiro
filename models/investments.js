/**
 * Sugestões EDUCATIVAS de investimentos de baixo risco, usando as taxas atuais do mercado.
 * Não é recomendação individual de investimento.
 */

// IR regressivo da renda fixa (por dias aplicados)
function incomeTaxRate(days) {
  if (days <= 180) return 0.225;
  if (days <= 360) return 0.2;
  if (days <= 720) return 0.175;
  return 0.15;
}

/** Simula aportes mensais iguais durante `months` meses. */
export function simulateMonthlyContributions({
  monthlyCents,
  annualRatePercent,
  months = 12,
  taxFree = false,
}) {
  const monthlyRate = Math.pow(1 + annualRatePercent / 100, 1 / 12) - 1;
  let gross = 0;
  let net = 0;

  for (let i = 0; i < months; i++) {
    const heldMonths = months - i;
    const value = monthlyCents * Math.pow(1 + monthlyRate, heldMonths);
    const gain = value - monthlyCents;
    const tax = taxFree ? 0 : gain * incomeTaxRate(heldMonths * 30);
    gross += value;
    net += value - tax;
  }

  const invested = monthlyCents * months;
  return {
    investedCents: invested,
    grossCents: Math.round(gross),
    netCents: Math.round(net),
    netGainCents: Math.round(net - invested),
  };
}

export function buildInvestmentPlan({ analysis, rates }) {
  const monthlyCents = Math.max(analysis.balanceCents, 0);
  const hasDebts = analysis.byCategory.some((c) => c.key === "dividas");

  const products = [
    {
      key: "tesouro_selic",
      name: "Tesouro Selic",
      risk: "Muito baixo",
      guarantee: "Tesouro Nacional",
      liquidity: "Diária (D+0 em dias úteis)",
      goal: "Reserva de emergência",
      rateLabel:
        rates.selic.value != null
          ? `≈ ${fmtPct(rates.selic.value)} a.a. (Selic)`
          : "Acompanha a Selic",
      annualRate: rates.selic.value,
      taxFree: false,
      note: "Taxa de custódia da B3 de 0,20% a.a. apenas sobre o que passar de R$ 10 mil.",
      link: "https://www.tesourodireto.com.br/",
    },
    {
      key: "cdb_100",
      name: "CDB com liquidez diária (100% do CDI ou mais)",
      risk: "Baixo",
      guarantee: "FGC até R$ 250 mil por CPF e instituição",
      liquidity: "Diária",
      goal: "Reserva de emergência",
      rateLabel:
        rates.cdi.value != null
          ? `≈ ${fmtPct(rates.cdi.value)} a.a. (100% CDI)`
          : "100% do CDI",
      annualRate: rates.cdi.value,
      taxFree: false,
      note: "Prefira bancos/corretoras sólidos e nunca aceite menos que 100% do CDI.",
    },
    {
      key: "lci_lca",
      name: "LCI / LCA (≈ 90% do CDI)",
      risk: "Baixo",
      guarantee: "FGC até R$ 250 mil por CPF e instituição",
      liquidity: "Após carência (geralmente 90 dias ou mais)",
      goal: "Objetivos de médio prazo",
      rateLabel:
        rates.cdi.value != null
          ? `≈ ${fmtPct(rates.cdi.value * 0.9)} a.a. isento de IR`
          : "≈ 90% do CDI, isento de IR",
      annualRate: rates.cdi.value != null ? rates.cdi.value * 0.9 : null,
      taxFree: true,
      note: "Isenta de Imposto de Renda para pessoa física. Não use para a reserva se houver carência longa.",
    },
    {
      key: "tesouro_ipca",
      name: "Tesouro IPCA+",
      risk: "Baixo (oscila se vender antes do vencimento)",
      guarantee: "Tesouro Nacional",
      liquidity: "Diária, mas o preço varia antes do vencimento",
      goal: "Longo prazo e aposentadoria",
      rateLabel:
        rates.ipca12m.value != null
          ? `IPCA (${fmtPct(rates.ipca12m.value)} em 12 meses) + taxa real`
          : "IPCA + taxa real",
      annualRate: null,
      taxFree: false,
      note: "Protege o poder de compra contra a inflação. Confira a taxa real do dia no site do Tesouro Direto.",
      link: "https://www.tesourodireto.com.br/",
    },
  ];

  const simulations =
    monthlyCents > 0
      ? [
          ...products
            .filter((p) => p.annualRate != null)
            .map((p) => ({
              key: p.key,
              name: p.name,
              ...simulateMonthlyContributions({
                monthlyCents,
                annualRatePercent: p.annualRate,
                taxFree: p.taxFree,
              }),
            })),
          ...(rates.poupanca
            ? [
                {
                  key: "poupanca",
                  name: "Poupança (comparação)",
                  ...simulateMonthlyContributions({
                    monthlyCents,
                    annualRatePercent: rates.poupanca.value,
                    taxFree: true,
                  }),
                },
              ]
            : []),
        ].sort((a, b) => b.netCents - a.netCents)
      : [];

  const steps = [];
  if (monthlyCents <= 0) {
    steps.push(
      "Por enquanto, o foco é equilibrar o orçamento. Investir pode esperar, e não há problema nisso: organizar as contas já é o primeiro passo.",
    );
  }
  if (hasDebts) {
    steps.push(
      "Se houver dívidas caras (cartão rotativo, cheque especial), quitá-las costuma render mais que qualquer investimento seguro. Vá uma de cada vez, sem deixar faltar o básico.",
    );
  }
  steps.push(
    `Aos poucos, monte uma reserva de emergência em Tesouro Selic ou CDB de liquidez diária. A meta é ${analysis.emergency.months} meses de gastos essenciais (≈ ${fmtBRL(analysis.emergency.targetCents)}), mas não se assuste com o valor: leva tempo para todo mundo, e qualquer quantia guardada já protege você.`,
  );
  steps.push(
    "Com a reserva formada, dá para pensar em objetivos: LCI/LCA e CDBs para médio prazo, Tesouro IPCA+ para longo prazo. Invista só o que não vai fazer falta no mês.",
  );

  return {
    monthlyCents,
    products,
    simulations,
    steps,
    ratesAvailable: rates.available,
  };
}

function fmtPct(value) {
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

function fmtBRL(cents) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

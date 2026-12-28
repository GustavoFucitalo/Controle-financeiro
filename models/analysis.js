import { formatBudget, SUGGESTED_BUDGET } from "./budget.js";
import { CATEGORIES } from "./categories.js";
const EMERGENCY_MONTHS = 6;

// Multiplica antes de dividir: com centavos inteiros, 55% sai 55 e não 55.00000000000001.
const pct = (part, whole) => (whole > 0 ? (part * 100) / whole : 0);

/**
 * `targets`: divisão da renda escolhida pelo usuário (até X% necessidades,
 * até Y% desejos, pelo menos Z% guardado/investido). Padrão: 50/30/20.
 */
export function analyzeFinances({
  incomeCents,
  expenses,
  targets = SUGGESTED_BUDGET,
}) {
  const total = expenses.reduce((sum, e) => sum + e.amount_cents, 0);
  const necessidades = expenses
    .filter((e) => e.kind === "necessidade")
    .reduce((sum, e) => sum + e.amount_cents, 0);
  const desejos = total - necessidades;
  const balance = incomeCents - total;

  const byCategory = Object.entries(CATEGORIES)
    .map(([key, cat]) => {
      const amount = expenses
        .filter((e) => e.category === key)
        .reduce((sum, e) => sum + e.amount_cents, 0);
      const limitCents = Math.round((incomeCents * cat.limit) / 100);
      return {
        key,
        label: cat.label,
        amountCents: amount,
        percent: pct(amount, incomeCents),
        limitPercent: cat.limit,
        excessCents: Math.max(0, amount - limitCents),
      };
    })
    .filter((c) => c.amountCents > 0)
    .sort((a, b) => b.amountCents - a.amountCents);

  const percents = {
    necessidade: pct(necessidades, incomeCents),
    desejo: pct(desejos, incomeCents),
    poupanca: pct(Math.max(balance, 0), incomeCents),
    comprometido: pct(total, incomeCents),
  };

  const status = getStatus({ incomeCents, balance, percents, targets });
  const suggestions = buildSuggestions({
    incomeCents,
    balance,
    desejos,
    byCategory,
    percents,
    expenses,
    targets,
  });

  const emergencyTargetCents = (necessidades || total) * EMERGENCY_MONTHS;
  const monthsToEmergency =
    balance > 0 && emergencyTargetCents > 0
      ? Math.ceil(emergencyTargetCents / balance)
      : null;

  return {
    incomeCents,
    targets,
    totalCents: total,
    necessidadesCents: necessidades,
    desejosCents: desejos,
    balanceCents: balance,
    percents,
    byCategory,
    status,
    suggestions,
    potentialSavingsCents: byCategory.reduce(
      (sum, c) => sum + c.excessCents,
      0,
    ),
    emergency: {
      months: EMERGENCY_MONTHS,
      targetCents: emergencyTargetCents,
      monthsToReach: monthsToEmergency,
    },
  };
}

/**
 * Qual mês usar no diagnóstico. O próximo, se ele já tem mais gastos (compras
 * no cartão só pesam na fatura) ou menos sobra; senão, o atual.
 */
export function pickDiagnosis(current, next) {
  const nextIsTighter =
    next.totalCents > current.totalCents ||
    next.balanceCents < current.balanceCents;
  return nextIsTighter ? next : current;
}

function getStatus({ incomeCents, balance, percents, targets }) {
  if (incomeCents <= 0) {
    return {
      level: "sem_renda",
      label: "Informe sua renda",
      message:
        "Cadastre sua renda mensal para enxergarmos juntos como está o seu orçamento.",
    };
  }
  if (balance < 0) {
    return {
      level: "critico",
      label: "Crítico",
      message:
        "Neste momento os gastos estão maiores que a renda. Isso acontece com muita gente e não quer dizer que você fez tudo errado. O mais importante agora é evitar que a diferença vire dívida, um passo de cada vez.",
    };
  }
  // Só é "pouca sobra" se a meta do próprio usuário não estiver abaixo disso.
  if (percents.poupanca < Math.min(10, targets.poupanca)) {
    return {
      level: "atencao",
      label: "Atenção",
      message:
        "As contas fecham, mas sobra pouco, e um imprevisto pode apertar. Pequenos ajustes, no seu ritmo, já ajudam a criar uma margem de segurança.",
    };
  }
  if (
    percents.poupanca < targets.poupanca ||
    percents.necessidade > targets.necessidade ||
    percents.desejo > targets.desejo
  ) {
    return {
      level: "atencao",
      label: "Quase lá",
      message: `Seu orçamento fecha no azul, e isso já é uma conquista. Ele ainda não está no equilíbrio ${formatBudget(targets)} da sua divisão da renda, mas encare isso como uma referência, não como uma regra rígida.`,
    };
  }
  return {
    level: "saudavel",
    label: "Saudável",
    message:
      "Parabéns! Seus gastos cabem na sua renda e ainda sobra para guardar. Continue assim.",
  };
}

function buildSuggestions({
  incomeCents,
  balance,
  desejos,
  byCategory,
  percents,
  expenses,
  targets,
}) {
  if (incomeCents <= 0) return [];
  const suggestions = [];

  if (balance < 0) {
    const deficit = -balance;
    const wantsCoverDeficit = desejos >= deficit;
    suggestions.push({
      priority: "alta",
      title: `Faltam ${fmt(deficit)} por mês para as contas fecharem`,
      detail: wantsCoverDeficit
        ? "Um bom começo é olhar os gastos marcados como desejo e ver o que dá para pausar por um tempo. Não precisa ser para sempre, só até as contas se equilibrarem. Se algum corte for pesado demais, tudo bem: busque outro."
        : `Mesmo cortando todos os gastos de desejo (${fmt(desejos)}), a conta não fecharia. Isso indica que o problema não é falta de controle: a renda está apertada para o custo de vida. Vale verificar benefícios a que você tenha direito, renegociar dívidas para baixar parcelas e, se possível, buscar uma renda extra. Procon e Defensoria Pública oferecem orientação gratuita.`,
      impactCents: deficit,
    });
  }

  if (percents.desejo > targets.desejo) {
    const excess = desejos - Math.round((incomeCents * targets.desejo) / 100);
    const top = expenses
      .filter((e) => e.kind === "desejo")
      .sort((a, b) => b.amount_cents - a.amount_cents)
      .slice(0, 3)
      .map((e) => `${e.description} (${fmt(e.amount_cents)})`)
      .join(", ");
    suggestions.push({
      priority: "alta",
      title: `Dá para trazer até ${fmt(excess)} de volta dos gastos de estilo de vida`,
      detail: `Esses gastos estão em ${percents.desejo.toFixed(0)}% da renda (referência: até ${targets.desejo}%). Os maiores são: ${top}. Você não precisa cortar tudo de uma vez, porque cortes radicais costumam não durar. Escolha um ou dois itens que façam menos falta e reduza aos poucos.`,
      impactCents: excess,
    });
  }

  for (const cat of byCategory) {
    if (cat.excessCents <= 0) continue;
    suggestions.push({
      priority: cat.excessCents > incomeCents * 0.05 ? "alta" : "media",
      title: `${cat.label}: ${cat.percent.toFixed(0)}% da renda (referência: até ${cat.limitPercent}%)`,
      detail: CATEGORIES[cat.key].tips.join(" "),
      impactCents: cat.excessCents,
    });
  }

  if (percents.necessidade > targets.necessidade) {
    suggestions.push({
      priority: "media",
      title: `Gastos essenciais acima de ${targets.necessidade}% da renda`,
      detail:
        "Isso é muito comum, principalmente em cidades caras ou quando a renda está apertada, e custos como moradia nem sempre podem mudar rápido. Se não der para reduzir os gastos fixos agora, tudo bem: foque nos variáveis e reavalie os fixos quando surgir uma oportunidade, como uma renovação de contrato ou um aumento de renda.",
      impactCents: 0,
    });
  }

  if (balance > 0) {
    suggestions.push({
      priority: "baixa",
      title: "Pague-se primeiro, mesmo que seja pouco",
      detail: `Se for possível, programe uma transferência automática de parte da sua sobra (até ${fmt(balance)}) para o dia em que o salário cair. Começar com um valor pequeno já cria o hábito, e ele pode crescer com o tempo. Deixe uma folga para imprevistos do mês.`,
      impactCents: 0,
    });
  }

  const order = { alta: 0, media: 1, baixa: 2 };
  return suggestions.sort(
    (a, b) =>
      order[a.priority] - order[b.priority] || b.impactCents - a.impactCents,
  );
}

function fmt(cents) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

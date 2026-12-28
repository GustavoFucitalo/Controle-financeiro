/** Contas usadas pelos gráficos. */

export const compactBRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Topo "redondo" do eixo Y (1, 2, 2,5 ou 5 × 10^n), sempre acima do máximo. */
export function niceMax(cents) {
  if (cents <= 0) return 100_00;
  const magnitude = 10 ** Math.floor(Math.log10(cents));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= cents);
  return step * magnitude;
}

/** Até `max` rótulos no eixo X, sempre incluindo o primeiro e o último. */
export function labelIndexes(length, max = 6) {
  if (length <= max) return [...Array(length).keys()];
  const step = Math.ceil((length - 1) / (max - 1));
  const indexes = [];
  for (let i = 0; i < length - 1; i += step) indexes.push(i);
  if (length - 1 - indexes.at(-1) < step / 2) indexes.pop();
  indexes.push(length - 1);
  return indexes;
}

const SLOTS = 4;
/** Cor preferida de cada categoria, para ela não mudar de um mês para outro. */
const PREFERRED_SLOT = {
  alimentacao: 0,
  moradia: 1,
  transporte: 2,
  lazer: 3,
  dividas: 0,
  educacao: 1,
  assinaturas: 2,
  saude: 3,
  compras: 0,
  cuidados: 3,
};

/**
 * Fatias do gráfico: as 4 maiores categorias e o resto em "Outros".
 * `byCategory` vem da maior para a menor. Percentual sobre o total de gastos.
 */
export function categorySlices(byCategory, totalCents) {
  const main = byCategory.filter((c) => c.key !== "outros").slice(0, SLOTS);
  const used = new Set();
  const slices = main.map((c) => {
    let slot = PREFERRED_SLOT[c.key] ?? 0;
    while (used.has(slot)) slot = (slot + 1) % SLOTS;
    used.add(slot);
    return {
      key: c.key,
      label: c.label,
      cents: c.amountCents,
      color: `var(--cat-${slot + 1})`,
    };
  });
  const rest = totalCents - slices.reduce((sum, s) => sum + s.cents, 0);
  if (rest > 0) {
    slices.push({
      key: "outros",
      label: "Outros",
      cents: rest,
      color: "var(--cat-other)",
    });
  }
  return slices.map((s) => ({ ...s, percent: (s.cents * 100) / totalCents }));
}

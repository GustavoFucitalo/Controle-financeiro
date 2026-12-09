/**
 * Taxas de referência atuais, direto da API pública do Banco Central (SGS).
 * Documentação: https://dadosabertos.bcb.gov.br/
 */
const SERIES = {
  selic: { code: 432, label: "Selic (meta)" },
  cdi: { code: 4389, label: "CDI (anualizado)" },
  ipca12m: { code: 13522, label: "IPCA (acumulado 12 meses)" },
};

const REVALIDATE_SECONDS = 60 * 60 * 6; // atualiza a cada 6 horas

async function fetchSeries(code) {
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados/ultimos/1?formato=json`;
  try {
    const response = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const [last] = await response.json();
    const value = Number(String(last?.valor).replace(",", "."));
    if (!Number.isFinite(value)) return null;
    return { value, date: last.data };
  } catch {
    return null;
  }
}

export async function getMarketRates() {
  const entries = await Promise.all(
    Object.entries(SERIES).map(async ([key, s]) => [
      key,
      { label: s.label, ...(await fetchSeries(s.code)) },
    ]),
  );
  const rates = Object.fromEntries(entries);

  // Regra da poupança: Selic > 8,5% a.a. => 0,5% a.m. + TR; senão 70% da Selic + TR (TR ignorada).
  if (rates.selic.value != null) {
    rates.poupanca = {
      label: "Poupança (estimada, sem TR)",
      value:
        rates.selic.value > 8.5
          ? (Math.pow(1.005, 12) - 1) * 100
          : rates.selic.value * 0.7,
      date: rates.selic.date,
    };
  }

  rates.available = rates.selic.value != null && rates.cdi.value != null;
  rates.source = "Banco Central do Brasil (SGS)";
  return rates;
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const MINUTE = 60 * 1000;
const respond = (valor) =>
  Promise.resolve(Response.json([{ data: "15/12/2026", valor }]));

let fetchMock;
let getMarketRates;

beforeEach(async () => {
  vi.useFakeTimers();
  fetchMock = vi.fn(() => respond("10,50"));
  vi.stubGlobal("fetch", fetchMock);
  // Módulo novo a cada teste: ele lembra das falhas anteriores.
  vi.resetModules();
  ({ getMarketRates } = await import("./market.js"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("getMarketRates", () => {
  it("lê as taxas e a data", async () => {
    const rates = await getMarketRates();
    expect(rates.available).toBe(true);
    expect(rates.selic).toMatchObject({ value: 10.5, date: "15/12/2026" });
  });

  it.each([
    ["acima de 8,5%: 0,5% ao mês", "10,50", 6.1678],
    ["até 8,5%: 70% da Selic", "8,50", 5.95],
  ])("estima a poupança com a Selic %s", async (_, selic, expected) => {
    fetchMock.mockImplementation(() => respond(selic));
    const rates = await getMarketRates();
    expect(rates.poupanca.value).toBeCloseTo(expected, 3);
  });

  it.each([
    ["sem conexão", () => Promise.reject(new TypeError("fetch failed"))],
    ["com erro 500", () => Promise.resolve(new Response("", { status: 500 }))],
    [
      "com resposta que não é JSON",
      () => Promise.resolve(new Response("<html>")),
    ],
    ["com lista vazia", () => Promise.resolve(Response.json([]))],
  ])("continua sem as taxas %s", async (_, response) => {
    fetchMock.mockImplementation(response);
    const rates = await getMarketRates();
    expect(rates.available).toBe(false);
    expect(rates.poupanca).toBeUndefined();
  });

  it("depois de uma falha, espera 5 minutos para tentar de novo", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await getMarketRates();
    const calls = fetchMock.mock.calls.length;
    fetchMock.mockImplementation(() => respond("10,50"));

    vi.advanceTimersByTime(4 * MINUTE);
    expect((await getMarketRates()).available).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(calls);

    vi.advanceTimersByTime(2 * MINUTE);
    expect((await getMarketRates()).available).toBe(true);
  });

  it("a falha de uma taxa não esconde as outras", async () => {
    fetchMock.mockImplementation((url) =>
      url.includes("sgs.13522/") ? Promise.reject(new Error()) : respond("10"),
    );
    const rates = await getMarketRates();
    expect(rates.available).toBe(true);
    expect(rates.ipca12m.value).toBeUndefined();
  });
});

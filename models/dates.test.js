import { describe, expect, it } from "vitest";
import {
  formatDateBR,
  formatMonthBR,
  isValidISODate,
  isValidMonth,
  lastDayOfMonth,
  monthBounds,
  shiftDate,
  shiftMonth,
  toLocalISODate,
} from "./dates.js";

describe("toLocalISODate", () => {
  it("usa o dia de Brasília, não o de UTC", () => {
    expect(toLocalISODate("2026-12-15T01:00:00Z")).toBe("2026-12-14");
    expect(toLocalISODate("2026-12-15T03:00:00Z")).toBe("2026-12-15");
  });
});

describe("isValidISODate", () => {
  it("aceita datas no formato AAAA-MM-DD que existem", () => {
    expect(isValidISODate("2026-12-14")).toBe(true);
    expect(isValidISODate("2024-02-29")).toBe(true);
  });

  it("recusa dias que não existem e outros formatos", () => {
    expect(isValidISODate("2026-02-30")).toBe(false);
    expect(isValidISODate("2025-02-29")).toBe(false);
    expect(isValidISODate("14/12/2026")).toBe(false);
    expect(isValidISODate("")).toBe(false);
    expect(isValidISODate(null)).toBe(false);
  });
});

describe("formatDateBR", () => {
  it("converte para dia/mês/ano", () => {
    expect(formatDateBR("2026-03-05")).toBe("05/03/2026");
  });
});

describe("meses", () => {
  it("valida o formato AAAA-MM", () => {
    expect(isValidMonth("2026-12")).toBe(true);
    expect(isValidMonth("2026-13")).toBe(false);
    expect(isValidMonth("2026-1")).toBe(false);
    expect(isValidMonth("1899-12")).toBe(false);
    expect(isValidMonth("2199-12")).toBe(true);
    expect(isValidMonth("9999-12")).toBe(false);
    expect(isValidMonth(undefined)).toBe(false);
  });

  it("anda para frente e para trás virando o ano", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });

  it("devolve o primeiro dia do mês e do mês seguinte", () => {
    expect(monthBounds("2026-12")).toEqual({
      start: "2026-12-01",
      next: "2027-01-01",
    });
  });

  it("devolve o último dia do mês, também em ano bissexto", () => {
    expect(lastDayOfMonth("2026-12")).toBe("2026-12-31");
    expect(lastDayOfMonth("2027-02")).toBe("2027-02-28");
    expect(lastDayOfMonth("2028-02")).toBe("2028-02-29");
  });

  it("muda o mês de uma data sem passar do último dia", () => {
    expect(shiftDate("2027-01-09", -8)).toBe("2026-05-09");
    expect(shiftDate("2027-01-31", 1)).toBe("2027-02-28");
    expect(shiftDate("2027-01-09", 0)).toBe("2027-01-09");
  });

  it("escreve o mês por extenso", () => {
    expect(formatMonthBR("2026-03")).toBe("março de 2026");
  });
});

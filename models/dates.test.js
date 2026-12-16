import { describe, expect, it } from "vitest";
import { formatDateBR, isValidISODate, toLocalISODate } from "./dates.js";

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

import { describe, expect, it } from "vitest";
import {
  clamp,
  daysOfMonth,
  monthsOfYear,
  moveByKey,
  rangeOf,
  startValue,
} from "./calendar.js";

describe("calendário", () => {
  it("abre no valor do campo ou, sem um válido, em hoje", () => {
    const range = rangeOf("month");
    expect(startValue("month", "2027-04", "2026-12-28", range)).toBe("2027-04");
    expect(startValue("month", "", "2026-12-28", range)).toBe("2026-12");
    expect(
      startValue("date", "2026-02-30", "2026-12-28", rangeOf("date")),
    ).toBe("2026-12-28");
  });

  it("respeita o primeiro e o último valor", () => {
    const range = rangeOf("date", "", "2026-12-28");
    expect(clamp("2027-01-04", range)).toBe("2026-12-28");
    expect(clamp("1800-01-01", range)).toBe("1900-01-01");
    expect(
      startValue("month", "", "2026-12-28", rangeOf("month", "2027-02")),
    ).toBe("2027-02");
  });

  it("monta os dias do mês a partir do domingo", () => {
    // 1º de dezembro de 2026 é uma terça-feira.
    const december = daysOfMonth("2026-12");
    expect(december.blanks).toBe(2);
    expect(december.days).toHaveLength(31);
    expect(december.days.at(-1)).toBe("2026-12-31");
    expect(daysOfMonth("2028-02").days).toHaveLength(29);
  });

  it("lista os meses do ano", () => {
    const months = monthsOfYear("2027-05-10");
    expect(months).toHaveLength(12);
    expect([months[0], months[11]]).toEqual(["2027-01", "2027-12"]);
  });

  it.each([
    ["ArrowRight", "2026-12-31", "days", "2027-01-01"],
    ["ArrowUp", "2026-12-03", "days", "2026-11-26"],
    ["PageDown", "2027-01-31", "days", "2027-02-28"],
    ["ArrowDown", "2026-12", "months", "2027-04"],
    ["PageUp", "2026-12", "months", "2025-12"],
    ["ArrowLeft", "2027-03-31", "months", "2027-02-28"],
    ["a", "2026-12", "months", null],
  ])("%s em %s (%s) vai para %s", (key, value, grid, expected) => {
    expect(moveByKey(key, value, grid)).toBe(expected);
  });
});

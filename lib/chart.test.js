import { describe, expect, it } from "vitest";
import { categorySlices, labelIndexes, niceMax } from "./chart.js";

const cat = (key, amountCents) => ({ key, label: key, amountCents });

describe("categorySlices", () => {
  it("mostra as 4 maiores e junta o resto em Outros", () => {
    const slices = categorySlices(
      [
        cat("outros", 40),
        cat("lazer", 20),
        cat("saude", 15),
        cat("moradia", 10),
        cat("compras", 10),
        cat("educacao", 5),
      ],
      100,
    );
    expect(slices.map((s) => [s.key, s.percent])).toEqual([
      ["lazer", 20],
      ["saude", 15],
      ["moradia", 10],
      ["compras", 10],
      ["outros", 45],
    ]);
    expect(new Set(slices.map((s) => s.color)).size).toBe(5);
  });

  it("não cria Outros vazio", () => {
    expect(categorySlices([cat("lazer", 10)], 10)).toHaveLength(1);
    expect(categorySlices([], 0)).toEqual([]);
  });
});

describe("eixos", () => {
  it("arredonda o topo para cima", () => {
    expect(niceMax(3500_00)).toBe(5000_00);
    expect(niceMax(0)).toBe(100_00);
  });

  it("inclui o primeiro e o último rótulo", () => {
    const indexes = labelIndexes(13);
    expect([indexes[0], indexes.at(-1)]).toEqual([0, 12]);
    expect(indexes.length).toBeLessThanOrEqual(6);
  });
});

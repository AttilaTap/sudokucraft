import { describe, expect, it } from "vitest";
import { UNITS, stringToGrid } from "./core";
import { CLUES, DIFFICULTIES, dailyDifficulty, generate, generateDaily } from "./generator";
import { rate } from "./rater";
import { countSolutions, randomFullGrid, solve } from "./solver";

const isValidSolution = (g: number[]) =>
  g.every((v) => v >= 1 && v <= 9) && UNITS.every((u) => new Set(u.map((i) => g[i])).size === 9);

// Well-known puzzles (Project Euler #96 grid 1 — singles only; "AI Escargot" — very hard)
const EASY = "003020600900305001001806400008102900700000008006708200002609500800203009005010300";
const ESCARGOT = "100007090030020008009600500005300900010080002600004000300000010040000007007000300";

describe("solver", () => {
  it("builds valid random full grids", () => {
    for (let n = 0; n < 20; n++) expect(isValidSolution(randomFullGrid())).toBe(true);
  });

  it("solves and detects uniqueness", () => {
    const g = stringToGrid(EASY);
    expect(countSolutions(g)).toBe(1);
    expect(isValidSolution(solve(g)!)).toBe(true);
    expect(countSolutions(new Array(81).fill(0))).toBe(2);
  });

  it("rejects conflicting clues", () => {
    const g = new Array(81).fill(0);
    g[0] = 5;
    g[1] = 5;
    expect(countSolutions(g)).toBe(0);
  });
});

describe("rater", () => {
  it("rates a singles-only puzzle as easy", () => expect(rate(stringToGrid(EASY))).toBe(1));
  it("rates AI Escargot as expert", () => expect(rate(stringToGrid(ESCARGOT))).toBe(4));
});

describe("generator", () => {
  for (const [idx, d] of DIFFICULTIES.entries()) {
    it(`generates unique ${d} puzzles at the right level and clue count`, () => {
      for (let n = 0; n < 5; n++) {
        const p = generate(d);
        expect(countSolutions(p.puzzle)).toBe(1);
        expect(p.level).toBe(idx + 1);
        const givens = p.puzzle.filter(Boolean).length;
        expect(givens).toBeGreaterThanOrEqual(CLUES[d][0]);
        expect(givens).toBeLessThanOrEqual(CLUES[d][1]);
        expect(isValidSolution(p.solution)).toBe(true);
        p.puzzle.forEach((v, i) => v && expect(v).toBe(p.solution[i]));
      }
    });
  }
});

describe("daily puzzle", () => {
  it("is identical for the same date and different across dates", () => {
    const a = generateDaily("2026-11-28");
    const b = generateDaily("2026-11-28");
    const c = generateDaily("2026-11-29");
    expect(a.puzzle).toEqual(b.puzzle);
    expect(a.puzzle).not.toEqual(c.puzzle);
    expect(countSolutions(a.puzzle)).toBe(1);
  });

  it("follows the weekday schedule", () => {
    expect(dailyDifficulty("2026-11-28")).toBe("hard"); // Saturday
    expect(dailyDifficulty("2026-11-29")).toBe("easy"); // Sunday
    expect(generateDaily("2026-11-28").difficulty).toBe("hard");
  });
});

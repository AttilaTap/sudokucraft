import { describe, expect, it } from "vitest";
import { emptyStats, isSaveDoc, newGame, parseSaveDoc } from "./game";
import { emptyProgress } from "./progress";
import { generate } from "./sudoku/generator";

const stats = { ...emptyStats(), easy: { played: 5, won: 4 } };
const progress = { ...emptyProgress(), streak: 3, bestStreak: 3, badges: { first: 1 } };

describe("save loading", () => {
  it("keeps a valid save as is", () => {
    const doc = { game: newGame(generate("easy")), stats, progress, updatedAt: 1 };
    expect(isSaveDoc(doc)).toBe(true);
    expect(parseSaveDoc(doc)?.game).toEqual(doc.game);
  });

  it("drops a broken game (stale-worker bug) but keeps stats, streak and badges", () => {
    const good = newGame(generate("easy"));
    // what the buggy update produced: difficulty object and a fully filled puzzle
    const broken = { ...good, difficulty: { difficulty: "easy" }, puzzle: good.solution, board: good.solution };
    const doc = { game: broken, stats, progress, updatedAt: 1 };

    expect(isSaveDoc(doc)).toBe(false); // the server still rejects it
    const parsed = parseSaveDoc(doc)!;
    expect(parsed.game).toBeNull();
    expect(parsed.stats.easy).toEqual({ played: 5, won: 4 });
    expect(parsed.progress?.streak).toBe(3);
    expect(parsed.progress?.badges).toEqual({ first: 1 });
  });

  it("upgrades saves from before progress existed", () => {
    const parsed = parseSaveDoc({ game: null, stats, updatedAt: 1 })!;
    expect(parsed.progress).toEqual(emptyProgress());
  });

  it("rejects garbage", () => {
    expect(parseSaveDoc(null)).toBeNull();
    expect(parseSaveDoc({ game: null, updatedAt: 1 })).toBeNull();
  });
});

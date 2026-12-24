import { describe, expect, it } from "vitest";
import { BEYOND_REGIONS, HARD_REGIONS, SMALL_REGIONS, X_WING_PUZZLES } from "@/game/fixtures";
import { generatePuzzle } from "@/game/generator";
import { gradeOf, gradePuzzle, needsXWing, solveLogically } from "@/game/logic";
import { solve } from "@/game/solver";
import { ALL_FAMILIES, CLASSIC_FAMILIES } from "@/game/squeeze";

describe("solveLogically", () => {
  it("solves an easy layout without a squeeze", () => {
    expect(solveLogically(SMALL_REGIONS, CLASSIC_FAMILIES)).toMatchObject({
      solved: true,
      squeezes: [],
    });
  });

  it("uses an X-wing where the simple deductions stall", () => {
    const solved = solveLogically(generatePuzzle(6, 121).regions, CLASSIC_FAMILIES);
    expect(solved).toMatchObject({
      solved: true,
      squeezes: [{ units: "row", lines: "column", count: 2 }],
    });
    expect(needsXWing(solved)).toBe(true);
  });

  it("does not call for an X-wing where none is needed", () => {
    expect(needsXWing(solveLogically(SMALL_REGIONS, CLASSIC_FAMILIES))).toBe(false);
  });
});

describe("gradePuzzle", () => {
  it("grades a layout that needs no squeeze easy", () => {
    expect(gradePuzzle(SMALL_REGIONS)).toBe("easy");
    expect(gradePuzzle(generatePuzzle(4, 1).regions)).toBe("easy");
  });

  it("grades puzzles made to need an X-wing medium or harder", () => {
    for (const [size, seed] of X_WING_PUZZLES) {
      expect(["medium", "hard"]).toContain(gradePuzzle(generatePuzzle(size, seed).regions));
    }
    expect(gradePuzzle(generatePuzzle(6, 121).regions)).toBe("medium");
  });

  it("grades a layout that needs a squeeze into regions hard", () => {
    expect(gradePuzzle(HARD_REGIONS)).toBe("hard");
    expect(gradeOf(solveLogically(HARD_REGIONS, CLASSIC_FAMILIES))).toBe("beyond");
  });

  it("grades a layout with one solution that reasoning can't finish beyond", () => {
    expect(solve(BEYOND_REGIONS).solutions).toHaveLength(1);
    expect(gradePuzzle(BEYOND_REGIONS)).toBe("beyond");
  });

  it("stops before its work would pass a step limit", () => {
    const full = solveLogically(HARD_REGIONS, ALL_FAMILIES);
    expect(full.gaveUp).toBe(false);
    const total = full.steps + full.squeezeSteps;
    for (const limit of [0, 50, Math.floor(total / 2), total - 1]) {
      const cut = solveLogically(HARD_REGIONS, ALL_FAMILIES, limit);
      expect(cut).toMatchObject({ solved: false, gaveUp: true });
      expect(cut.steps + cut.squeezeSteps).toBeLessThanOrEqual(limit);
    }
    expect(solveLogically(HARD_REGIONS, ALL_FAMILIES, total)).toEqual(full);
  });

  it("counts the squeeze search apart from the simple deductions", () => {
    const classic = solveLogically(HARD_REGIONS, CLASSIC_FAMILIES);
    const all = solveLogically(HARD_REGIONS, ALL_FAMILIES);
    expect(all.squeezeSteps).toBeGreaterThan(0);
    expect(all.steps).toBeGreaterThanOrEqual(classic.steps);
  });
});

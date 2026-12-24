import { describe, expect, it } from "vitest";
import { SMALL_REGIONS } from "@/game/fixtures";
import { generatePuzzle } from "@/game/generator";
import { needsXWing, solveLogically } from "@/game/logic";
import { CLASSIC_FAMILIES } from "@/game/squeeze";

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

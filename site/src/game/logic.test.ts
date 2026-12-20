import { describe, expect, it } from "vitest";
import { SMALL_REGIONS } from "@/game/fixtures";
import { generatePuzzle } from "@/game/generator";
import { needsXWing, solveLogically } from "@/game/logic";

describe("solveLogically", () => {
  it("solves an easy layout without a squeeze", () => {
    expect(solveLogically(SMALL_REGIONS)).toMatchObject({ solved: true, squeezes: [] });
  });

  it("uses an X-wing where the simple deductions stall", () => {
    const solved = solveLogically(generatePuzzle(6, 121).regions);
    expect(solved).toMatchObject({ solved: true, squeezes: ["rows"] });
    expect(needsXWing(solved)).toBe(true);
  });

  it("does not call for an X-wing where none is needed", () => {
    expect(needsXWing(solveLogically(SMALL_REGIONS))).toBe(false);
  });
});

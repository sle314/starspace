import { describe, expect, it } from "vitest";
import { SMALL_REGIONS, SMALL_STARS } from "@/game/fixtures";
import { solutionGrid, solve } from "@/game/solver";

describe("solve", () => {
  it("finds the one solution of a small layout", () => {
    const { solutions, gaveUp } = solve(SMALL_REGIONS);
    expect(gaveUp).toBe(false);
    expect(solutions).toEqual([SMALL_STARS]);
  });

  it("stops at two solutions when there are many", () => {
    // Rows as regions: any valid star layout solves it.
    const rows = Array.from({ length: 6 }, (_, row) => Array<number>(6).fill(row));
    expect(solve(rows).solutions).toHaveLength(2);
  });

  it("lists more solutions when asked to", () => {
    const rows = Array.from({ length: 6 }, (_, row) => Array<number>(6).fill(row));
    const { solutions } = solve(rows, Number.POSITIVE_INFINITY, 5);
    expect(solutions).toHaveLength(5);
    expect(new Set(solutions.map((solution) => JSON.stringify(solution))).size).toBe(5);
  });

  it("reports layouts with no solution", () => {
    // Region 0 fills two whole rows, so one of them can never get a star of its own.
    const regions = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 1, 2, 2],
      [3, 3, 3, 3],
    ];
    expect(solve(regions).solutions).toEqual([]);
  });

  it("gives up when the step budget runs out", () => {
    const result = solve(SMALL_REGIONS, 0);
    expect(result.gaveUp).toBe(true);
    expect(result.solutions).toEqual([]);
  });
});

describe("solutionGrid", () => {
  it("marks the stars", () => {
    const grid = solutionGrid(3, [[1, 2]]);
    expect(grid).toEqual([
      [false, false, false],
      [false, false, true],
      [false, false, false],
    ]);
  });
});

import { describe, expect, it } from "vitest";
import { SMALL_REGIONS, SMALL_STARS } from "@/game/fixtures";
import { makeGrid } from "@/game/puzzle";
import {
  type CellState,
  findConflicts,
  isSolved,
  nextMark,
  withAutoCrosses,
  withoutAutoCrosses,
} from "@/game/rules";

function gridWith(stars: readonly (readonly [number, number])[]): CellState[][] {
  const grid = makeGrid<CellState>(5, "empty");
  for (const [row, col] of stars) (grid[row] as CellState[])[col] = "star";
  return grid;
}

describe("nextMark", () => {
  it("cycles empty, cross, star and back", () => {
    expect(nextMark("empty")).toBe("cross");
    expect(nextMark("cross")).toBe("star");
    expect(nextMark("star")).toBe("empty");
    expect(nextMark("auto-cross")).toBe("cross");
  });
});

describe("withAutoCrosses", () => {
  it("rules out the row, column, region and neighbours of a star", () => {
    const grid = withAutoCrosses(gridWith([[2, 0]]), SMALL_REGIONS);
    expect(grid[2]).toEqual(["star", "auto-cross", "auto-cross", "auto-cross", "auto-cross"]);
    expect(grid.map((line) => line[0])).toEqual([
      "auto-cross",
      "auto-cross",
      "star",
      "auto-cross",
      "auto-cross",
    ]);
    expect(grid[1]?.[1]).toBe("auto-cross"); // touching
    expect(grid[3]?.[1]).toBe("auto-cross"); // touching
    expect(grid[0]?.[4]).toBe("empty");
  });

  it("keeps the player's own crosses and drops stale automatic ones", () => {
    const grid = gridWith([]);
    (grid[0] as CellState[])[0] = "cross";
    (grid[4] as CellState[])[4] = "auto-cross";
    const result = withAutoCrosses(grid, SMALL_REGIONS);
    expect(result[0]?.[0]).toBe("cross");
    expect(result[4]?.[4]).toBe("empty");
    expect(withoutAutoCrosses(result)).toEqual(withoutAutoCrosses(grid));
  });
});

describe("findConflicts", () => {
  it("flags stars sharing a row, column or region, or touching", () => {
    const touching = findConflicts(
      gridWith([
        [0, 0],
        [1, 1],
      ]),
      SMALL_REGIONS,
    );
    expect(touching[0]?.[0]).toBe(true);
    expect(touching[1]?.[1]).toBe(true);

    const sameRow = findConflicts(
      gridWith([
        [4, 0],
        [4, 4],
      ]),
      SMALL_REGIONS,
    );
    expect(sameRow[4]?.[0]).toBe(true);

    const sameRegion = findConflicts(
      gridWith([
        [0, 2],
        [3, 0],
      ]),
      SMALL_REGIONS,
    );
    expect(sameRegion[0]?.[2]).toBe(true);

    const fine = findConflicts(
      gridWith([
        [0, 0],
        [2, 4],
      ]),
      SMALL_REGIONS,
    );
    expect(fine.flat().some(Boolean)).toBe(false);
  });
});

describe("isSolved", () => {
  it("accepts the solution and nothing short of it", () => {
    expect(isSolved(withAutoCrosses(gridWith(SMALL_STARS), SMALL_REGIONS), SMALL_REGIONS)).toBe(
      true,
    );
    expect(isSolved(gridWith(SMALL_STARS.slice(0, 4)), SMALL_REGIONS)).toBe(false);
    expect(
      isSolved(
        gridWith([
          [0, 1],
          [1, 3],
          [2, 0],
          [3, 2],
          [4, 4],
        ]),
        SMALL_REGIONS,
      ),
    ).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { findSqueeze } from "@/game/squeeze";

/** An open grid from rows of text: `o` is open, `.` is not. */
function openGrid(...rows: string[]): boolean[][] {
  return rows.map((row) => [...row].map((mark) => mark === "o"));
}

const transpose = (grid: boolean[][]) =>
  grid.map((_, col) => grid.map((line) => line[col] ?? false));

// Every row, or every column, its own region.
const ROW_REGIONS = Array.from({ length: 5 }, (_, row) => Array<number>(5).fill(row));
const COLUMN_REGIONS = Array.from({ length: 5 }, () => [0, 1, 2, 3, 4]);

describe("findSqueeze", () => {
  // Rows 1 and 3 can only have their stars in columns 2 and 4, so row 5's cells there go.
  const xWing = openGrid(".o.o.", "ooooo", ".o.o.", "ooooo", "oo.oo");

  it("finds two rows confined to two columns, and crosses out the rest of those columns", () => {
    expect(findSqueeze(xWing, COLUMN_REGIONS)).toEqual({
      kind: "rows",
      units: [0, 2],
      lines: [1, 3],
      cells: [
        [1, 1],
        [1, 3],
        [3, 1],
        [3, 3],
        [4, 1],
        [4, 3],
      ],
    });
  });

  it("finds two columns confined to two rows", () => {
    const found = findSqueeze(transpose(xWing), ROW_REGIONS);
    expect(found).toMatchObject({ kind: "columns", units: [0, 2], lines: [1, 3] });
    expect(found?.cells).toContainEqual([1, 4]);
  });

  it("finds two regions confined to two rows, and crosses out the rest of those rows", () => {
    const regions = [
      [0, 0, 2, 2, 2],
      [1, 1, 2, 2, 2],
      [3, 3, 3, 4, 4],
      [3, 3, 3, 4, 4],
      [3, 3, 3, 4, 4],
    ];
    const open = openGrid("ooooo", "oo...", "ooooo", "ooooo", "ooooo");
    expect(findSqueeze(open, regions)).toMatchObject({
      kind: "regionsInRows",
      units: [0, 1],
      lines: [0, 1],
      cells: [
        [0, 2],
        [0, 3],
        [0, 4],
      ],
    });
  });

  it("offers a region squeeze before an X-wing that does the same work", () => {
    // Regions 1 and 3 are rows 1 and 3, so they too can only have their stars in columns 2, 4.
    expect(findSqueeze(xWing, ROW_REGIONS)).toMatchObject({
      kind: "regionsInColumns",
      units: [0, 2],
      lines: [1, 3],
    });
  });

  it("finds nothing when the two lines have no other open cell", () => {
    const quiet = openGrid(".o.o.", ".....", ".o.o.", ".....", "o....");
    expect(findSqueeze(quiet, ROW_REGIONS)).toBeNull();
  });

  it("finds nothing when two rows spread over three columns", () => {
    const spread = openGrid(".o.o.", "ooooo", "oo...", "ooooo", "ooooo");
    expect(findSqueeze(spread, ROW_REGIONS)).toBeNull();
  });
});

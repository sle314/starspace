import { describe, expect, it } from "vitest";
import { ALL_FAMILIES, CLASSIC_FAMILIES, findSqueeze } from "@/game/squeeze";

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
    expect(findSqueeze(xWing, COLUMN_REGIONS, CLASSIC_FAMILIES)).toEqual({
      family: { units: "row", lines: "column", count: 2 },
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
    const found = findSqueeze(transpose(xWing), ROW_REGIONS, CLASSIC_FAMILIES);
    expect(found).toMatchObject({
      family: { units: "column", lines: "row", count: 2 },
      units: [0, 2],
      lines: [1, 3],
    });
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
    expect(findSqueeze(open, regions, CLASSIC_FAMILIES)).toMatchObject({
      family: { units: "region", lines: "row", count: 2 },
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
    expect(findSqueeze(xWing, ROW_REGIONS, CLASSIC_FAMILIES)).toMatchObject({
      family: { units: "region", lines: "column", count: 2 },
      units: [0, 2],
      lines: [1, 3],
    });
  });

  it("finds nothing when the two lines have no other open cell", () => {
    const quiet = openGrid(".o.o.", ".....", ".o.o.", ".....", "o....");
    expect(findSqueeze(quiet, ROW_REGIONS, CLASSIC_FAMILIES)).toBeNull();
  });

  it("finds nothing when two rows spread over three columns", () => {
    const spread = openGrid(".o.o.", "ooooo", "oo...", "ooooo", "ooooo");
    expect(findSqueeze(spread, ROW_REGIONS, CLASSIC_FAMILIES)).toBeNull();
  });

  // Rows 1, 3 and 5 can only have their stars in columns 2, 4 and 6, though no two of them
  // share two columns, so only the three together squeeze.
  const threeRows = openGrid(".o.o..", "oooooo", "...o.o", "oooooo", ".o...o", "oooooo");
  const SIX_ROW_REGIONS = Array.from({ length: 6 }, (_, row) => Array<number>(6).fill(row));

  it("finds three rows confined to three columns, which the classic squeezes miss", () => {
    expect(findSqueeze(threeRows, SIX_ROW_REGIONS, CLASSIC_FAMILIES)).toBeNull();
    const found = findSqueeze(threeRows, SIX_ROW_REGIONS, [
      { units: "row", lines: "column", count: 3 },
    ]);
    expect(found).toEqual({
      family: { units: "row", lines: "column", count: 3 },
      units: [0, 2, 4],
      lines: [1, 3, 5],
      cells: [
        [1, 1],
        [1, 3],
        [1, 5],
        [3, 1],
        [3, 3],
        [3, 5],
        [5, 1],
        [5, 3],
        [5, 5],
      ],
    });
    // Each region here is a row, so the same squeeze reads first as three regions.
    expect(findSqueeze(threeRows, SIX_ROW_REGIONS, ALL_FAMILIES)).toMatchObject({
      family: { units: "region", lines: "column", count: 3 },
      units: [0, 2, 4],
      lines: [1, 3, 5],
    });
  });

  it("finds four rows confined to four columns, where no smaller group is", () => {
    const fourRows = openGrid("oo....", ".oo...", "..oo..", "o..o..", "oooooo", "oooo..");
    expect(findSqueeze(fourRows, SIX_ROW_REGIONS, CLASSIC_FAMILIES)).toBeNull();
    const found = findSqueeze(fourRows, SIX_ROW_REGIONS, [
      { units: "row", lines: "column", count: 3 },
      { units: "row", lines: "column", count: 4 },
    ]);
    expect(found).toMatchObject({
      family: { units: "row", lines: "column", count: 4 },
      units: [0, 1, 2, 3],
      lines: [0, 1, 2, 3],
    });
    expect(found?.cells).toHaveLength(8);
  });

  it("finds two rows confined to two regions, and crosses out the rest of those regions", () => {
    const regions = [
      [0, 0, 1, 1, 1],
      [0, 0, 1, 1, 1],
      [2, 2, 1, 3, 3],
      [2, 2, 4, 3, 3],
      [2, 4, 4, 4, 3],
    ];
    const open = openGrid("ooooo", "ooooo", "ooooo", "ooooo", "o.ooo");
    expect(findSqueeze(open, regions, CLASSIC_FAMILIES)).toBeNull();
    expect(findSqueeze(open, regions, ALL_FAMILIES)).toEqual({
      family: { units: "row", lines: "region", count: 2 },
      units: [0, 1],
      lines: [0, 1],
      cells: [[2, 2]],
    });
  });
});

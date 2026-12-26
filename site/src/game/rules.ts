import { at, makeGrid, type Position, positions, setAt, touches } from "@/game/puzzle";

/** What a cell shows. `auto-cross` is a cell ruled out by a star, which the player never set. */
export type CellState = "empty" | "cross" | "star" | "auto-cross";

/** Tapping cycles empty → cross → star → empty. A ruled-out cell looks crossed, so a tap
 * there places a star, as on a cross. */
export function nextMark(state: CellState): CellState {
  if (state === "cross" || state === "auto-cross") return "star";
  if (state === "star") return "empty";
  return "cross";
}

export function starsOf(grid: CellState[][]): Position[] {
  const stars: Position[] = [];
  grid.forEach((line, row) => {
    line.forEach((state, col) => {
      if (state === "star") stars.push([row, col]);
    });
  });
  return stars;
}

/** The player's own marks, without the cells ruled out for them. */
export function withoutAutoCrosses(grid: CellState[][]): CellState[][] {
  return grid.map((line) => line.map((state) => (state === "auto-cross" ? "empty" : state)));
}

/** Whether stars in `a` and `b` break a rule together: same row, column or region, or
 * touching. A cell clashes with itself. */
export function clashes(regions: number[][], a: Position, b: Position): boolean {
  return (
    a[0] === b[0] ||
    a[1] === b[1] ||
    touches(a, b) ||
    at(regions, a[0], a[1]) === at(regions, b[0], b[1])
  );
}

/** The cells a star in `cell` rules out (row, column, region, neighbours), `cell` included. */
export function ruledOutBy(regions: number[][], cell: Position): Position[] {
  return positions(regions.length).filter((other) => clashes(regions, cell, other));
}

/** Rules out every empty cell that shares a row, column or region with a star, or touches one. */
export function withAutoCrosses(grid: CellState[][], regions: number[][]): CellState[][] {
  const result = withoutAutoCrosses(grid);
  for (const star of starsOf(result)) {
    for (const [r, c] of ruledOutBy(regions, star)) {
      if (at(result, r, c) === "empty") setAt(result, r, c, "auto-cross");
    }
  }
  return result;
}

/** True for every star that shares a row, column or region with another, or touches one. */
export function findConflicts(grid: CellState[][], regions: number[][]): boolean[][] {
  const conflicts = makeGrid(grid.length, false);
  const stars = starsOf(grid);
  stars.forEach((a, i) => {
    for (const b of stars.slice(i + 1)) {
      if (clashes(regions, a, b)) {
        setAt(conflicts, ...a, true);
        setAt(conflicts, ...b, true);
      }
    }
  });
  return conflicts;
}

/** One star in every row, column and region, and none touching. */
export function isSolved(grid: CellState[][], regions: number[][]): boolean {
  const stars = starsOf(grid);
  return (
    stars.length === grid.length &&
    !stars.some((a, i) => stars.slice(i + 1).some((b) => clashes(regions, a, b)))
  );
}

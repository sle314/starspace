import { at, makeGrid, type Position, touches } from "@/game/puzzle";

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

/** The cells a star in `cell` rules out (row, column, region, neighbours), `cell` included. */
export function ruledOutBy(regions: number[][], cell: Position): Position[] {
  const size = regions.length;
  const [row, col] = cell;
  const region = at(regions, row, col);
  const cells: Position[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const near = Math.abs(r - row) <= 1 && Math.abs(c - col) <= 1;
      if (r === row || c === col || near || at(regions, r, c) === region) cells.push([r, c]);
    }
  }
  return cells;
}

/** Rules out every empty cell that shares a row, column or region with a star, or touches one. */
export function withAutoCrosses(grid: CellState[][], regions: number[][]): CellState[][] {
  const result = withoutAutoCrosses(grid);
  for (const star of starsOf(result)) {
    for (const [r, c] of ruledOutBy(regions, star)) {
      if (at(result, r, c) === "empty") (result[r] as CellState[])[c] = "auto-cross";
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
      const clash =
        a[0] === b[0] ||
        a[1] === b[1] ||
        at(regions, a[0], a[1]) === at(regions, b[0], b[1]) ||
        touches(a, b);
      if (clash) {
        (conflicts[a[0]] as boolean[])[a[1]] = true;
        (conflicts[b[0]] as boolean[])[b[1]] = true;
      }
    }
  });
  return conflicts;
}

/** One star in every row, column and region, and none touching. */
export function isSolved(grid: CellState[][], regions: number[][]): boolean {
  const size = grid.length;
  const stars = starsOf(grid);
  if (stars.length !== size) return false;
  const distinct = (values: number[]) => new Set(values).size === size;
  if (!distinct(stars.map(([row]) => row))) return false;
  if (!distinct(stars.map(([, col]) => col))) return false;
  if (!distinct(stars.map(([row, col]) => at(regions, row, col)))) return false;
  return !stars.some((a, i) => stars.slice(i + 1).some((b) => touches(a, b)));
}

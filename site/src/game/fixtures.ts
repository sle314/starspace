import { makeGrid, type Position } from "@/game/puzzle";
import type { CellState } from "@/game/rules";

/** A 5 × 5 layout with one solution (made by `generatePuzzle(5, 11)`). */
export const SMALL_REGIONS = [
  [4, 4, 4, 3, 0],
  [4, 3, 3, 3, 0],
  [4, 3, 3, 0, 0],
  [4, 1, 1, 1, 2],
  [1, 1, 1, 2, 2],
];

export const SMALL_STARS = [
  [0, 0],
  [1, 2],
  [2, 4],
  [3, 1],
  [4, 3],
] as const;

/** Sizes and seeds whose search for a puzzle that needs an X-wing finds one. */
export const X_WING_PUZZLES = [
  [6, 3],
  [7, 3],
  [8, 6],
] as const;

/** A 5 × 5 layout that needs a squeeze of rows or columns into regions, so grades hard (made
 * by `generatePuzzle(5, 19)`). */
export const HARD_REGIONS = [
  [4, 4, 1, 1, 1],
  [4, 3, 3, 3, 1],
  [3, 3, 3, 3, 0],
  [3, 3, 2, 0, 0],
  [2, 2, 2, 0, 0],
];

/** A 5 × 5 layout with one solution that the steps hints know can't finish (made by
 * `generatePuzzle(5, 4)`). */
export const BEYOND_REGIONS = [
  [2, 2, 4, 4, 4],
  [3, 2, 4, 3, 4],
  [3, 3, 3, 3, 1],
  [3, 0, 3, 1, 1],
  [3, 0, 0, 0, 0],
];

/** A 5 × 5 grid with stars in `stars` and every other cell empty. */
export function gridWithStars(stars: readonly Position[]): CellState[][] {
  const grid = makeGrid<CellState>(5, "empty");
  for (const [row, col] of stars) (grid[row] as CellState[])[col] = "star";
  return grid;
}

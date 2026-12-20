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

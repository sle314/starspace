import type { Puzzle } from "@/game/puzzle";
import { solutionGrid } from "@/game/solver";

/** The lesson's 6 × 6 Easy puzzle, written out (made by `generatePuzzle(6, 11, "easy")`) so a
 * later generator change can't move the cells the lesson's text points at. */
export const LESSON_PUZZLE: Puzzle = {
  size: 6,
  seed: 11,
  level: "easy",
  regions: [
    [4, 2, 2, 3, 3, 3],
    [4, 2, 1, 1, 5, 3],
    [4, 1, 1, 5, 5, 3],
    [4, 4, 1, 5, 5, 5],
    [0, 0, 1, 5, 5, 5],
    [0, 1, 1, 1, 5, 5],
  ],
  solution: solutionGrid(6, [
    [0, 2],
    [1, 5],
    [2, 0],
    [3, 4],
    [4, 1],
    [5, 3],
  ]),
};

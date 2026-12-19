import { describe, expect, it } from "vitest";
import { newBoard, tapCell } from "@/game/board";
import { SMALL_REGIONS, SMALL_STARS } from "@/game/fixtures";
import { generatePuzzle } from "@/game/generator";
import { getHint } from "@/game/hints";
import { makeGrid } from "@/game/puzzle";
import { type CellState, withAutoCrosses } from "@/game/rules";
import { solutionGrid } from "@/game/solver";

const solution = solutionGrid(5, SMALL_STARS);

function grid(stars: readonly (readonly [number, number])[], crosses = false): CellState[][] {
  const result = makeGrid<CellState>(5, "empty");
  for (const [row, col] of stars) (result[row] as CellState[])[col] = "star";
  return crosses ? withAutoCrosses(result, SMALL_REGIONS) : result;
}

describe("getHint", () => {
  it("points out a misplaced star first, saying why", () => {
    const hint = getHint(
      grid([
        [0, 1],
        [1, 2],
      ]),
      solution,
      SMALL_REGIONS,
    );
    expect(hint).toMatchObject({ row: 0, col: 1, action: "cross", kind: "misplacedTouching" });
    expect(hint?.values).toMatchObject({ row: 1, col: 2, otherRow: 2, otherCol: 3 });
  });

  it("says a lone wrong star isn't part of the solution", () => {
    expect(getHint(grid([[0, 1]]), solution, SMALL_REGIONS)?.kind).toBe("misplaced");
  });

  it("crosses out cells next to a star when they are still empty", () => {
    expect(getHint(grid([[2, 4]]), solution, SMALL_REGIONS)).toMatchObject({
      row: 1,
      col: 3,
      action: "cross",
      kind: "touchesStar",
      values: { starRow: 3, starCol: 5 },
    });
  });

  it("reveals a star the player crossed out before deducing anything from it", () => {
    const crossed = grid([]);
    (crossed[3] as CellState[])[1] = "cross";
    expect(getHint(crossed, solution, SMALL_REGIONS)).toMatchObject({
      row: 3,
      col: 1,
      action: "star",
      kind: "reveal",
    });
  });

  it("returns null once the puzzle is solved", () => {
    expect(getHint(grid(SMALL_STARS, true), solution, SMALL_REGIONS)).toBeNull();
  });

  it("leads to the solution when every hint is followed", () => {
    for (const seed of [1, 2, 3]) {
      const puzzle = generatePuzzle(7, seed);
      let board = newBoard(puzzle.size);
      for (let step = 0; step < 200 && !board.solved; step++) {
        const hint = getHint(board.grid, puzzle.solution, puzzle.regions);
        if (!hint) break;
        expect(puzzle.solution[hint.row]?.[hint.col]).toBe(hint.action === "star");
        const taps = hint.action === "star" ? 2 : 1;
        for (let tap = 0; tap < taps; tap++) {
          if (board.grid[hint.row]?.[hint.col] === "cross" && hint.action === "star") {
            board = tapCell(board, puzzle.regions, hint.row, hint.col);
            break;
          }
          board = tapCell(board, puzzle.regions, hint.row, hint.col);
        }
      }
      expect(board.solved).toBe(true);
    }
  });
});

import { describe, expect, it } from "vitest";
import { type Board, newBoard, tapCell } from "@/game/board";
import { SMALL_REGIONS, SMALL_STARS, X_WING_PUZZLES } from "@/game/fixtures";
import { generatePuzzle } from "@/game/generator";
import { getHint, type Hint } from "@/game/hints";
import { levelsAt } from "@/game/levels";
import { LEVELS } from "@/game/logic";
import { makeGrid, type Puzzle } from "@/game/puzzle";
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
      const board = followHints(puzzle, () => {});
      expect(board.solved).toBe(true);
    }
  });

  it("explains an X-wing on a puzzle that needs one, and never has to reveal a star", () => {
    const puzzle = generatePuzzle(6, 121);
    const kinds: string[] = [];
    const board = followHints(puzzle, (hint) => kinds.push(hint.kind));
    expect(board.solved).toBe(true);
    expect(kinds.some((kind) => kind === "xWingRows" || kind === "xWingColumns")).toBe(true);
    expect(kinds).not.toContain("reveal");
  });

  it("explains the squeezes of three lines or into regions where the classic ones stall", () => {
    // Before those squeezes, hints ran out on both of these and revealed a star.
    for (const [size, seed] of [
      [8, 11],
      [9, 4],
    ] as const) {
      const kinds: string[] = [];
      const board = followHints(generatePuzzle(size, seed), (hint) => kinds.push(hint.kind));
      expect(board.solved).toBe(true);
      expect(kinds.some((kind) => kind.startsWith("squeeze"))).toBe(true);
      expect(kinds).not.toContain("reveal");
    }
  });

  it("never reveals a star on a puzzle made for a level, and needs that level's hardest step", () => {
    const levelOf = (kind: string) => {
      if (kind.startsWith("squeeze")) return "hard";
      if (kind.startsWith("xWing") || kind.startsWith("regionsIn")) return "medium";
      return "easy";
    };
    for (let size = 4; size <= 11; size++) {
      for (const level of levelsAt(size)) {
        const kinds: string[] = [];
        const board = followHints(generatePuzzle(size, 1, level), (hint) => kinds.push(hint.kind));
        expect(board.solved).toBe(true);
        expect(kinds).not.toContain("reveal");
        const hardest = LEVELS.findLast((each) => kinds.some((kind) => levelOf(kind) === each));
        expect({ size, level, hardest }).toEqual({ size, level, hardest: level });
      }
    }
  }, 60_000);

  it("uses an X-wing on each puzzle made to need one", () => {
    for (const [size, seed] of X_WING_PUZZLES) {
      const kinds: string[] = [];
      const board = followHints(generatePuzzle(size, seed), (hint) => kinds.push(hint.kind));
      expect(board.solved).toBe(true);
      expect(kinds.some((kind) => kind === "xWingRows" || kind === "xWingColumns")).toBe(true);
      expect(kinds).not.toContain("reveal");
    }
  });
});

/** Plays `puzzle` from an empty board by doing what each hint says, checking each is right. */
function followHints(puzzle: Puzzle, seen: (hint: Hint) => void): Board {
  let board = newBoard(puzzle.size);
  for (let step = 0; step < 400 && !board.solved; step++) {
    const hint = getHint(board.grid, puzzle.solution, puzzle.regions);
    if (!hint) break;
    seen(hint);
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
  return board;
}

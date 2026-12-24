import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { newBoard, tapCell } from "@/game/board";
import { SMALL_REGIONS, SMALL_STARS } from "@/game/fixtures";
import { generatePuzzle } from "@/game/generator";
import { getHint } from "@/game/hints";
import type { Puzzle } from "@/game/puzzle";
import { solutionGrid } from "@/game/solver";
import { messages } from "@/i18n/messages";
import { hintMessageValues } from "@/play/board.helpers";

// Recorded before difficulty levels changed the engine: a puzzle link someone already shared
// must keep opening the same puzzle, and hints must keep explaining it the same way.

const t = createTranslator({ locale: "en", messages });

/** A layout as one line per row, a region as one base-36 digit, and the answer's star columns. */
function described({ regions, solution }: Pick<Puzzle, "regions" | "solution">) {
  return {
    regions: regions.map((line) => line.map((region) => region.toString(36)).join("")),
    starColumns: solution.map((line) => line.indexOf(true)),
  };
}

/** Every hint met playing the puzzle from an empty board by doing what each hint says. */
function hintsPlayed(puzzle: Pick<Puzzle, "size" | "regions" | "solution">): string[] {
  let board = newBoard(puzzle.size);
  const seen: string[] = [];
  for (let step = 0; step < 600 && !board.solved; step++) {
    const hint = getHint(board.grid, puzzle.solution, puzzle.regions);
    if (!hint) break;
    const message = t(`board.hints.${hint.kind}`, hintMessageValues(hint.values));
    seen.push(
      `${hint.kind} ${hint.action} r${hint.row + 1}c${hint.col + 1} ${JSON.stringify(hint.values)} ${message}`,
    );
    board = tapCell(board, puzzle.regions, hint.row, hint.col);
    if (hint.action === "star" && board.grid[hint.row]?.[hint.col] !== "star") {
      board = tapCell(board, puzzle.regions, hint.row, hint.col);
    }
  }
  return seen;
}

/** The hints before reasoning first runs out (a star is revealed) or, since levels came, a
 * squeeze of three or more lines, or into regions, is needed: what the engine may extend past,
 * but never change. */
function beforeReasoningRunsOut(played: string[]): string[] {
  const end = played.findIndex((line) => /^(reveal|squeeze[A-Z]\w*) /.test(line));
  return end === -1 ? played : played.slice(0, end);
}

// Seeds 1–10 include the ones from 6 × 6 to 8 × 8 that search for an X-wing (3, 6 and 9),
// some of which find none and keep their first puzzle (6 at 6 × 6 and 7 × 7; 3 and 9 at 8 × 8).
const SEEDS = Array.from({ length: 10 }, (_, index) => index + 1);

// Seeds that take well under a second at these sizes.
const QUICK_BIG_SEEDS = [
  [13, 7],
  [14, 7],
  [15, 5],
  [16, 6],
] as const;

// Puzzles whose hints run out of reasoning today and reveal a star.
const STALLING = [
  [8, 7],
  [8, 11],
  [9, 1],
  [9, 4],
  [10, 1],
  [10, 2],
  [11, 1],
  [11, 2],
  [12, 2],
  [12, 4],
] as const;

describe("puzzles made before difficulty levels", () => {
  for (let size = 4; size <= 12; size++) {
    it(`stay the same at ${size} × ${size}`, () => {
      const made = SEEDS.map((seed) => ({ seed, ...described(generatePuzzle(size, seed)) }));
      expect(made).toMatchSnapshot();
    }, 60_000);
  }

  it("stay the same from 13 × 13 to 16 × 16", () => {
    const made = QUICK_BIG_SEEDS.map(([size, seed]) => ({
      size,
      seed,
      ...described(generatePuzzle(size, seed)),
    }));
    expect(made).toMatchSnapshot();
  }, 60_000);
});

describe("hints given before difficulty levels", () => {
  it("stay the same on the small fixture", () => {
    const puzzle = { size: 5, regions: SMALL_REGIONS, solution: solutionGrid(5, SMALL_STARS) };
    const played = hintsPlayed(puzzle);
    expect(beforeReasoningRunsOut(played)).toEqual(played);
    expect(played).toMatchSnapshot();
  });

  for (const [size, seed] of STALLING) {
    it(`stay the same on the ${size} × ${size} puzzle of seed ${seed}, which reveals a star`, () => {
      const played = hintsPlayed(generatePuzzle(size, seed));
      expect(beforeReasoningRunsOut(played).length).toBeLessThan(played.length);
      expect(beforeReasoningRunsOut(played)).toMatchSnapshot();
    }, 60_000);
  }
});

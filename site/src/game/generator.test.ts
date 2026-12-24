import { describe, expect, it } from "vitest";
import { X_WING_PUZZLES } from "@/game/fixtures";
import { generatePuzzle, growRegions, randomStars, wantsXWing } from "@/game/generator";
import { needsXWing, solveLogically } from "@/game/logic";
import { at, MAX_SIZE, MIN_SIZE, type Position, touches } from "@/game/puzzle";
import { seededRandom } from "@/game/random";
import { isSolved } from "@/game/rules";
import { solve } from "@/game/solver";
import { CLASSIC_FAMILIES } from "@/game/squeeze";

const answerGrid = (solution: boolean[][]) =>
  solution.map((line) => line.map((star) => (star ? ("star" as const) : ("empty" as const))));

/** True when every region is one piece. */
function connected(regions: number[][]): boolean {
  const size = regions.length;
  const seen = new Set<number>();
  for (let region = 0; region < size; region++) {
    const cells = regions.flatMap((line, row) =>
      line.flatMap((value, col) => (value === region ? [[row, col] as const] : [])),
    );
    const first = cells[0];
    if (!first) return false;
    const queue = [first];
    const reached = new Set([first[0] * size + first[1]]);
    for (let next = queue.pop(); next; next = queue.pop()) {
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ] as const) {
        const r = next[0] + dr;
        const c = next[1] + dc;
        if (regions[r]?.[c] === region && !reached.has(r * size + c)) {
          reached.add(r * size + c);
          queue.push([r, c]);
        }
      }
    }
    if (reached.size !== cells.length) return false;
    for (const id of reached) seen.add(id);
  }
  return seen.size === size * size;
}

/** Breaks of the layout rules: a region too small or too big, or too many in one line. */
function unbalanced(regions: number[][]): string[] {
  const size = regions.length;
  const min = size >= 14 ? 4 : Math.max(3, Math.floor(size * 0.6));
  const max = Math.ceil(size * 1.8);
  const allowedFlat = size <= 6 ? 0 : size <= 9 ? 1 : Math.floor(size * 0.15);
  const problems: string[] = [];
  let flat = 0;
  for (let region = 0; region < size; region++) {
    const cells = regions.flatMap((line, row) =>
      line.flatMap((value, col) => (value === region ? [[row, col] as const] : [])),
    );
    if (cells.length < min) problems.push(`region ${region} has ${cells.length} cells`);
    if (cells.length > max) problems.push(`region ${region} has ${cells.length} cells`);
    const rows = new Set(cells.map(([row]) => row));
    const cols = new Set(cells.map(([, col]) => col));
    if (rows.size <= 1 || cols.size <= 1) flat++;
  }
  if (flat > allowedFlat) problems.push(`${flat} regions lie in one line`);
  return problems;
}

describe("randomStars", () => {
  it("places one star per row and column, none touching", () => {
    for (const size of [4, 8, 16]) {
      const stars = randomStars(size, seededRandom(size));
      expect(stars).toHaveLength(size);
      expect(new Set(stars.map(([, col]) => col)).size).toBe(size);
      expect(stars.map(([row]) => row)).toEqual(Array.from({ length: size }, (_, row) => row));
      for (let i = 1; i < size; i++) {
        expect(touches(stars[i - 1] as Position, stars[i] as Position)).toBe(false);
      }
    }
  });
});

describe("growRegions", () => {
  it("gives each star its own region", () => {
    const random = seededRandom(3);
    const stars = randomStars(8, random);
    const regions = Array.from({ length: 50 }, () => growRegions(8, stars, random)).find(Boolean);
    if (!regions) throw new Error("no_regions_grown");
    expect(new Set(stars.map(([row, col]) => at(regions, row, col))).size).toBe(8);
  });
});

describe("generatePuzzle", () => {
  it("makes the same puzzle from the same seed", () => {
    expect(generatePuzzle(7, 123)).toEqual(generatePuzzle(7, 123));
    expect(generatePuzzle(7, 123).regions).not.toEqual(generatePuzzle(7, 124).regions);
  });

  for (const size of [MIN_SIZE, 5, 6, 7, 8, 9, 10]) {
    it(`makes ${size} × ${size} puzzles with exactly one solution, the stored one`, () => {
      for (const seed of [1, 2, 3, 4, 5]) {
        const puzzle = generatePuzzle(size, seed);
        expect(puzzle.size).toBe(size);
        expect(puzzle.seed).toBe(seed);
        expect(new Set(puzzle.regions.flat())).toEqual(
          new Set(Array.from({ length: size }, (_, i) => i)),
        );
        expect(connected(puzzle.regions)).toBe(true);
        expect(unbalanced(puzzle.regions)).toEqual([]);
        const { solutions } = solve(puzzle.regions);
        expect(solutions).toHaveLength(1);
        expect(isSolved(answerGrid(puzzle.solution), puzzle.regions)).toBe(true);
      }
    });
  }

  it("looks for a puzzle that needs an X-wing for one seed in three at the middle sizes", () => {
    expect([3, 4, 5].map((seed) => wantsXWing(7, seed))).toEqual([true, false, false]);
    expect(wantsXWing(5, 3)).toBe(false);
    expect(wantsXWing(9, 3)).toBe(false);
    for (const [size, seed] of X_WING_PUZZLES) {
      expect(needsXWing(solveLogically(generatePuzzle(size, seed).regions, CLASSIC_FAMILIES))).toBe(
        true,
      );
    }
  });

  it("keeps 12 × 12 regions within the size and shape rules after its repairs", () => {
    for (const seed of [1, 2, 3]) {
      expect(unbalanced(generatePuzzle(12, seed).regions)).toEqual([]);
    }
  });

  // Seeds that take a second or two each, so the test stays quick.
  it(`makes ${MAX_SIZE} × ${MAX_SIZE} puzzles with one solution, within the rules`, () => {
    for (const seed of [2, 4, 6, 10]) {
      const puzzle = generatePuzzle(MAX_SIZE, seed);
      expect(connected(puzzle.regions)).toBe(true);
      expect(solve(puzzle.regions).solutions).toHaveLength(1);
      expect(isSolved(answerGrid(puzzle.solution), puzzle.regions)).toBe(true);
      expect(unbalanced(puzzle.regions)).toEqual([]);
    }
  }, 60_000);
});

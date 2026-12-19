import { describe, expect, it } from "vitest";
import { generatePuzzle, growRegions, randomStars } from "@/game/generator";
import { at, MAX_SIZE, MIN_SIZE, type Position, touches } from "@/game/puzzle";
import { seededRandom } from "@/game/random";
import { isSolved } from "@/game/rules";
import { solve } from "@/game/solver";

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
        const { solutions } = solve(puzzle.regions);
        expect(solutions).toHaveLength(1);
        expect(isSolved(answerGrid(puzzle.solution), puzzle.regions)).toBe(true);
      }
    });
  }

  it(`makes a ${MAX_SIZE} × ${MAX_SIZE} puzzle with one solution`, () => {
    const puzzle = generatePuzzle(MAX_SIZE, 6);
    expect(solve(puzzle.regions).solutions).toHaveLength(1);
    expect(isSolved(answerGrid(puzzle.solution), puzzle.regions)).toBe(true);
  }, 30_000);
});

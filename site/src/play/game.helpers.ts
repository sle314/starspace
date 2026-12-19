import { MAX_SIZE, MIN_SIZE, type Puzzle } from "@/game/puzzle";

export const DEFAULT_SIZE = 5;

export function clampSize(size: number): number {
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, size));
}

/** Big grids are slow to make, so several workers race on different seeds where the
 * machine has cores to spare. */
export function workerCount(size: number, cores: number): number {
  if (size < 11) return 1;
  return cores >= 8 ? 3 : 2;
}

/** The address of a puzzle, so a reload or a shared link makes the same one again. */
export function puzzleSearch(puzzle: Pick<Puzzle, "size" | "seed">): string {
  return `?size=${puzzle.size}&seed=${puzzle.seed}`;
}

/** The puzzle an address asks for, or null when it names none (or names one badly). */
export function requestedPuzzle(search: string): { size: number; seed: number } | null {
  const params = new URLSearchParams(search);
  const size = Number(params.get("size"));
  const seed = Number(params.get("seed"));
  const valid =
    Number.isInteger(size) &&
    size === clampSize(size) &&
    params.get("seed") !== null &&
    Number.isInteger(seed) &&
    seed >= 0 &&
    seed <= 0xffffffff;
  return valid ? { size, seed } : null;
}

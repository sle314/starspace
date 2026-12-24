import { effectiveLevel } from "@/game/levels";
import { LEVELS, type Level } from "@/game/logic";
import { MAX_SIZE, MIN_SIZE, type Puzzle } from "@/game/puzzle";

export const DEFAULT_SIZE = 5;

export function clampSize(size: number): number {
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, size));
}

/** Big grids are slow to make, so several workers race on different seeds where the
 * machine has cores to spare; one that doesn't report its cores gets one worker. */
export function workerCount(size: number, cores: number | undefined): number {
  if (size < 11 || cores === undefined) return 1;
  if (cores >= 8) return 3;
  return cores >= 4 ? 2 : 1;
}

/** What makes a puzzle again: its size, seed and level (null for one made as before levels). */
export interface PuzzleName {
  size: number;
  seed: number;
  level: Level | null;
}

/** A puzzle as far as naming it goes: one on screen, or one an address asks for. */
export type ShownPuzzle = Pick<Puzzle, "size" | "seed"> & { level?: Level | null };

/** The address of a puzzle, so a reload or a shared link makes the same one again. */
export function puzzleSearch({ size, seed, level }: ShownPuzzle): string {
  return level ? `?size=${size}&level=${level}&seed=${seed}` : `?size=${size}&seed=${seed}`;
}

/** The puzzle an address asks for, or null when it names none (or names one badly). An
 * unknown level means none, as before levels; a level the size doesn't offer moves to the
 * nearest one it does, as the menu would. */
export function requestedPuzzle(search: string): PuzzleName | null {
  const params = new URLSearchParams(search);
  const size = wholeNumber(params.get("size"));
  const seed = wholeNumber(params.get("seed"));
  if (size === null || seed === null || size !== clampSize(size) || seed > 0xffffffff) return null;
  const asked = LEVELS.find((level) => level === params.get("level"));
  return { size, seed, level: asked ? effectiveLevel(size, asked) : null };
}

// Digits only: `Number` would also read "", " 7", "0x10" and "1e3" as numbers.
function wholeNumber(text: string | null): number | null {
  return text !== null && /^\d{1,10}$/.test(text) ? Number(text) : null;
}

/** What the game does when the address changes from `previous` to `search`. */
export type AddressAction =
  | ({ type: "open" } & PuzzleName)
  | { type: "leave" }
  | { type: "keep" }
  | { type: "stay" };

/** Makes the game follow the address, as Back and Forward change it: a newly named puzzle
 * opens, an address naming none goes back to the menu. Only a change counts, because the
 * game writes the address a moment after it shows a board: until then it still reads "/",
 * or names the board before. `shown` is the puzzle on screen; `busy`, one is being made.
 * "keep" stops that making and keeps the board on screen. */
export function addressAction(
  previous: string,
  search: string,
  shown: ShownPuzzle | null,
  busy: boolean,
): AddressAction {
  if (previous === search) return { type: "stay" };
  const requested = requestedPuzzle(search);
  if (requested) {
    const isShown =
      shown?.size === requested.size &&
      shown.seed === requested.seed &&
      (shown.level ?? null) === requested.level;
    if (!isShown) return { type: "open", ...requested };
    // Back to the board on screen while another is being made: stop making that one.
    return busy ? { type: "keep" } : { type: "stay" };
  }
  return shown || busy ? { type: "leave" } : { type: "stay" };
}

/** How hard a puzzle is: the hardest step reasoning needs, among the steps hints explain. */
export const LEVELS = ["easy", "medium", "hard"] as const;
export type Level = (typeof LEVELS)[number];
/** A level, or "beyond" for a layout reasoning can't finish, where a hint reveals a star. */
export type Grade = Level | "beyond";

/** The grid sizes each level is made at: where a phone lands 95% of seeds on the level in
 * about two seconds. Other sizes either almost never have such a puzzle or take too long. */
export const LEVEL_SIZES: Record<Level, { min: number; max: number }> = {
  easy: { min: 4, max: 8 },
  medium: { min: 5, max: 9 },
  hard: { min: 5, max: 11 },
};

export function offersLevel(size: number, level: Level): boolean {
  return size >= LEVEL_SIZES[level].min && size <= LEVEL_SIZES[level].max;
}

/** The levels made at `size`, easiest first; none from 12 × 12 up. */
export function levelsAt(size: number): Level[] {
  return LEVELS.filter((level) => offersLevel(size, level));
}

/** The level a puzzle of `size` gets when `choice` is asked for: the nearest one the size
 * offers, or null where it offers none. */
export function effectiveLevel(size: number, choice: Level): Level | null {
  const offered = levelsAt(size);
  const first = offered[0];
  const last = offered.at(-1);
  if (!first || !last) return null;
  const index = Math.min(
    Math.max(LEVELS.indexOf(choice), LEVELS.indexOf(first)),
    LEVELS.indexOf(last),
  );
  return LEVELS[index] ?? null;
}

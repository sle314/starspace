import { LEVELS, type Level } from "@/game/logic";

const STORAGE_KEY = "level";
export const DEFAULT_LEVEL: Level = "medium";

// A choice storage refused to save (private mode, quota full) lasts for this page only, and
// wins over whatever storage still holds.
let unstored: Level | null = null;

/** The level the player last chose, or medium. */
export function chosenLevel(): Level {
  if (unstored) return unstored;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return LEVELS.find((level) => level === stored) ?? DEFAULT_LEVEL;
  } catch {
    return DEFAULT_LEVEL;
  }
}

export function storeLevel(level: Level): void {
  try {
    localStorage.setItem(STORAGE_KEY, level);
    unstored = null;
  } catch {
    unstored = level;
  }
}

import { LEVELS, type Level } from "@/game/levels";
import { storedChoice } from "@/shared/stored-choice";

export const DEFAULT_LEVEL: Level = "medium";

const levelChoice = storedChoice({ key: "level", choices: LEVELS, fallback: DEFAULT_LEVEL });

/** The level the player last chose, or medium. */
export function chosenLevel(): Level {
  return levelChoice.read();
}

export function storeLevel(level: Level): void {
  levelChoice.save(level);
}

import { effectiveLevel, LEVEL_SIZES, levelsAt } from "@/game/levels";
import { LEVELS, type Level } from "@/game/logic";
import type { Translate } from "@/i18n";

export type MenuText = Translate<"levelName" | "noLevels" | "levelAbove" | "levelBelow">;

export interface LevelOption {
  level: Level;
  label: string;
  /** The level Start will make: the choice, or the nearest level the size offers. */
  checked: boolean;
  disabled: boolean;
}

/** Why the size shows a level other than the one chosen, or none, or null when it shows it. */
function levelNote(size: number, choice: Level, shown: Level | null, t: MenuText): string | null {
  if (shown === null) return t("noLevels");
  if (shown === choice) return null;
  const { min, max } = LEVEL_SIZES[choice];
  return size > max
    ? t("levelAbove", { choice, shown, limit: max })
    : t("levelBelow", { choice, shown, limit: min });
}

/** The level radios for a grid size and the player's choice, and what to say when the size
 * moves the choice or offers no level. */
export function levelOptions(size: number, choice: Level, t: MenuText) {
  const shown = effectiveLevel(size, choice);
  const offered = levelsAt(size);
  const options: LevelOption[] = LEVELS.map((level) => ({
    level,
    label: t("levelName", { level }),
    checked: level === shown,
    disabled: !offered.includes(level),
  }));
  return {
    levelOptions: options,
    noLevels: shown === null,
    levelNote: levelNote(size, choice, shown, t),
  };
}

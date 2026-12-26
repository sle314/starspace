import { LEVELS, type Level } from "@/game/levels";
import { pageStorage } from "@/shared/page-storage";
import { createStoredChoice } from "@/shared/stored-choice";

const DEFAULT_LEVEL: Level = "medium";

/** The level the player last chose, kept in this browser and followed across its tabs. */
export const levelChoice = createStoredChoice<Level>({
  key: "level",
  parse: (text) => LEVELS.find((level) => level === text) ?? DEFAULT_LEVEL,
  format: (level) => level,
  empty: DEFAULT_LEVEL,
  logEvents: { readFailed: "level_read_failed", saveFailed: "level_save_failed" },
  storage: pageStorage,
  events: typeof window === "undefined" ? null : window,
});

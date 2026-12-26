import type { Level } from "@/game/levels";
import type { Puzzle } from "@/game/puzzle";

export interface GenerateRequest {
  size: number;
  seed: number;
  /** Null for a puzzle made as before levels. */
  level: Level | null;
}

export type GenerateResponse =
  | { type: "success"; puzzle: Puzzle }
  | { type: "error"; message: string };

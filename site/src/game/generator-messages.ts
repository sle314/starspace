import type { Puzzle } from "@/game/puzzle";

export type GenerateResponse =
  | { type: "success"; puzzle: Puzzle }
  | { type: "error"; message: string };

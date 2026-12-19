import type { Puzzle } from "@/game/puzzle";

export interface GenerateRequest {
  size: number;
  seed: number;
}

export type GenerateResponse =
  | { type: "success"; puzzle: Puzzle }
  | { type: "error"; message: string };

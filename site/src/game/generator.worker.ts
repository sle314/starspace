import { generatePuzzle } from "@/game/generator";
import type { GenerateRequest, GenerateResponse } from "@/game/generator-messages";

// Runs off the main thread: a large grid can take seconds to generate.
self.onmessage = (event: MessageEvent<GenerateRequest>) => {
  const { size, seed, level } = event.data;
  let response: GenerateResponse;
  try {
    response = { type: "success", puzzle: generatePuzzle(size, seed, level) };
  } catch (error) {
    response = { type: "error", message: error instanceof Error ? error.message : String(error) };
  }
  self.postMessage(response);
};

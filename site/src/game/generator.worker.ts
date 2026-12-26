import { generatePuzzle } from "@/game/generator";
import type { GenerateResponse } from "@/game/generator-messages";
import type { PuzzleName } from "@/game/puzzle";
import { errorMessage } from "@/shared/error-message";

// Runs off the main thread: a large grid can take seconds to generate.
self.onmessage = (event: MessageEvent<PuzzleName>) => {
  const { size, seed, level } = event.data;
  let response: GenerateResponse;
  try {
    response = { type: "success", puzzle: generatePuzzle(size, seed, level) };
  } catch (error) {
    response = { type: "error", message: errorMessage(error) };
  }
  self.postMessage(response);
};

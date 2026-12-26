import type { GenerateResponse } from "@/game/generator-messages";
import type { Level } from "@/game/levels";
import type { Puzzle, PuzzleName } from "@/game/puzzle";

/** What a cancelled job rejects with, which is not a failure. */
export class CancelledError extends Error {
  constructor() {
    super("puzzle_generation_cancelled");
    this.name = "CancelledError";
  }
}

export interface PuzzleJob {
  /** The first puzzle any worker makes; rejects when all of them fail. */
  result: Promise<Puzzle>;
  cancel: () => void;
}

/** Generates a puzzle in `count` web workers at once, worker `i` on seed `seed + i`. */
export function generateInWorkers(
  size: number,
  seed: number,
  level: Level | null,
  count: number,
): PuzzleJob {
  const workers: Worker[] = [];
  const stop = () => {
    for (const worker of workers) worker.terminate();
  };
  try {
    for (let i = 0; i < count; i++) {
      workers.push(
        new Worker(new URL("../game/generator.worker.ts", import.meta.url), { type: "module" }),
      );
    }
  } catch (error) {
    stop();
    throw error;
  }
  let cancel = stop;

  const result = new Promise<Puzzle>((resolve, reject) => {
    let failures = 0;
    const fail = (message: string) => {
      failures++;
      if (failures === count) {
        stop();
        reject(new Error(message));
      }
    };
    cancel = () => {
      stop();
      reject(new CancelledError());
    };
    workers.forEach((worker, index) => {
      worker.onmessage = (event: MessageEvent<GenerateResponse>) => {
        if (event.data.type === "success") {
          stop();
          resolve(event.data.puzzle);
        } else {
          fail(event.data.message);
        }
      };
      // A worker that fails to load reports no message.
      worker.onerror = (event) => fail(event.message || "puzzle_worker_failed");
      worker.onmessageerror = () => fail("puzzle_worker_failed");
      const request: PuzzleName = { size, seed: (seed + index) >>> 0, level };
      worker.postMessage(request);
    });
  });
  return { result, cancel: () => cancel() };
}

export function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

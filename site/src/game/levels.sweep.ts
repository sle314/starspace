import { describe, expect, it } from "vitest";
import { LEVEL_STEPS, searchPuzzle } from "@/game/generator";
import { levelsAt } from "@/game/levels";
import { gradePuzzle } from "@/game/logic";

const SEEDS = Array.from({ length: 40 }, (_, index) => (index + 1) * 104_729 + 3);

// Each pair must land 95% of seeds on its level within its budget, and no seed may spend more;
// the log shows how much of the budget the seeds spent, to size `LEVEL_STEPS`.
describe("levels", () => {
  for (let size = 4; size <= 11; size++) {
    for (const level of levelsAt(size)) {
      it(`lands 95% of seeds on ${level} at ${size} × ${size}`, () => {
        const started = performance.now();
        const runs = SEEDS.map((seed) => searchPuzzle(size, seed, level));
        const hits = runs.filter((run) => gradePuzzle(run.puzzle.regions) === level).length;
        const steps = runs.map((run) => run.steps).sort((a, b) => a - b);
        console.info("level_sweep", {
          size,
          level,
          hits,
          seeds: SEEDS.length,
          medianSteps: steps[Math.floor(steps.length / 2)],
          maxSteps: steps.at(-1),
          budget: LEVEL_STEPS[size],
          msPerSeed: Math.round((performance.now() - started) / SEEDS.length),
        });
        expect(hits / SEEDS.length).toBeGreaterThanOrEqual(0.95);
        expect(steps.at(-1)).toBeLessThanOrEqual(LEVEL_STEPS[size] as number);
      });
    }
  }
});

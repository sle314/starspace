import { type Grade, LEVELS, type Level, offersLevel } from "@/game/levels";
import { gradeOf, needsXWing, solveLogically } from "@/game/logic";
import { at, type Puzzle } from "@/game/puzzle";
import { seededRandom } from "@/game/random";
import {
  breakRivals,
  chargeLayouts,
  growRegions,
  nextLayout,
  type RivalledLayout,
  randomStars,
  relabel,
} from "@/game/regions";
import { solutionGrid, solve } from "@/game/solver";
import { ALL_FAMILIES, CLASSIC_FAMILIES } from "@/game/squeeze";
import { spend, type Work } from "@/game/work";

// Solver steps: roughly a thousand take a millisecond on a laptop.
const STEPS_PER_CHECK = 200_000;
const totalSteps = (size: number) => (size <= 12 ? 5_000_000 : 40_000_000);
const MAX_LAYOUTS = 500;

/** From this size up, a fresh layout has hundreds of other solutions, too many to check for
 * one at a time: each check lists many, and they are all broken before the next check. A
 * layout whose checks run out of steps twice is also dropped for a fresh one, as it rarely
 * comes good. Smaller grids keep one rival per check, which keeps their puzzles as they were. */
const MANY_RIVALS_SIZE = 15;
const solutionsPerCheck = (size: number) => (size >= MANY_RIVALS_SIZE ? 32 : 2);
const slowChecksPerLayout = (size: number) =>
  size >= MANY_RIVALS_SIZE ? 1 : Number.POSITIVE_INFINITY;

/** One seed in three asks for a puzzle that needs an X-wing. Only about one puzzle in two
 * hundred does, so the search gets its own step budget, solver and reasoning work counted
 * alike; when it runs out, the first puzzle made is kept. From 9 × 9 up a try costs too much
 * to find one often, so those sizes don't ask. */
const X_WING_SIZES = { min: 6, max: 8 };
const X_WING_STEPS = 1_000_000;

export function wantsXWing(size: number, seed: number): boolean {
  return size >= X_WING_SIZES.min && size <= X_WING_SIZES.max && seed % 3 === 0;
}

/** The work a search for a level may spend, solver checks, grading and the layouts it makes
 * counted alike: about half as much again as 95% of seeds need for the size's rarest offered
 * level, and at least what any seed's first puzzle costs, as measured with `pnpm sweep:levels`. */
export const LEVEL_STEPS: Record<number, number> = {
  4: 2_000,
  5: 200_000,
  6: 250_000,
  7: 170_000,
  8: 600_000,
  9: 1_200_000,
  10: 1_050_000,
  11: 1_750_000,
};

/** How far a grade is from the level asked for; a layout hints can't finish is furthest. */
function distance(grade: Grade, level: Level): number {
  if (grade === "beyond") return LEVELS.length;
  return Math.abs(LEVELS.indexOf(grade) - LEVELS.indexOf(level));
}

/** Makes a puzzle with exactly one solution; the same size, seed and level always give the
 * same puzzle. See `searchPuzzle`. */
export function generatePuzzle(size: number, seed: number, level?: Level | null): Puzzle {
  return searchPuzzle(size, seed, level).puzzle;
}

/** Makes a puzzle as `generatePuzzle` does, along with the work a level search spent (0 with
 * no level). It picks an answer, grows regions around its stars, then reshapes the regions,
 * keeping them balanced, until no other solution is left.
 *
 * With a level, it keeps making puzzles until one grades as that level, settling for the
 * closest grade made when `levelBudget` (`LEVEL_STEPS` unless given) runs out. Every piece of the search is charged to
 * that budget, and each is cut off before it would overspend, so once there is a puzzle to
 * settle for the work stays within it; only the first puzzle may cost more, as there is
 * nothing to settle for until it is made. With none, a seed that `wantsXWing` keeps making
 * puzzles until one needs an X-wing, settling for its first when `X_WING_STEPS` runs out; the
 * puzzles links from before levels name. Throws when the step budget runs out before any
 * puzzle, or when the size doesn't offer the level. */
export function searchPuzzle(
  size: number,
  seed: number,
  level?: Level | null,
  levelBudget = LEVEL_STEPS[size] ?? 0,
): { puzzle: Puzzle; steps: number } {
  if (level && !offersLevel(size, level)) throw new Error("level_not_offered");
  const random = seededRandom(seed);
  let budget = totalSteps(size);
  const pickyAboutXWing = !level && wantsXWing(size, seed);
  let first: Puzzle | null = null;
  let xWingBudget = X_WING_STEPS;
  // Left unlimited until the first puzzle, then held to the level's budget.
  const levelWork: Work | undefined = level ? { steps: 0 } : undefined;
  const levelLeft = () =>
    levelWork ? (levelWork.limit ?? Number.POSITIVE_INFINITY) - levelWork.steps : 0;
  let closest: { puzzle: Puzzle; distance: number } | null = null;
  const done = (puzzle: Puzzle) => ({ puzzle, steps: levelWork?.steps ?? 0 });

  for (let layout = 0; layout < MAX_LAYOUTS && budget > 0; layout++) {
    if (!chargeLayouts(levelWork, size, 1) && closest) return done(closest.puzzle);
    const stars = randomStars(size, random);
    let regions = growRegions(size, stars, random);
    if (!regions) continue;
    const answer = solutionGrid(size, stars);
    const path: RivalledLayout[] = [];
    let slowChecks = 0;

    for (let repair = 0; repair < size * size && budget > 0; repair++) {
      // A check can visit one node past its limit before giving up.
      const checkLimit = Math.min(STEPS_PER_CHECK, budget, levelWork ? levelLeft() - 1 : budget);
      if (closest && checkLimit < 0) return done(closest.puzzle);
      const check = solve(regions, checkLimit, solutionsPerCheck(size));
      budget -= check.steps;
      if (levelWork) {
        spend(levelWork, check.steps);
        if (closest && levelLeft() <= 0) return done(closest.puzzle);
      }
      if (first) {
        xWingBudget -= check.steps;
        if (xWingBudget <= 0) return done(first);
      }
      if (check.gaveUp) slowChecks++;
      if (slowChecks > slowChecksPerLayout(size)) break;
      if (check.solutions.length === 1) {
        const puzzle: Puzzle = { size, seed, regions: relabel(regions, random), solution: answer };
        if (levelWork && level) {
          // Graded as hints will see it: the order squeezes are tried in depends on region labels.
          const reasoning = solveLogically(puzzle.regions, ALL_FAMILIES, levelLeft());
          spend(levelWork, reasoning.steps + reasoning.squeezeSteps);
          if (reasoning.gaveUp && closest) return done(closest.puzzle);
          const grade = gradeOf(reasoning);
          const made = { puzzle: { ...puzzle, level, grade }, distance: distance(grade, level) };
          if (made.distance === 0) return done(made.puzzle);
          if (!closest || made.distance < closest.distance) closest = made;
          levelWork.limit = levelBudget;
          if (levelLeft() <= 0) return done(closest.puzzle);
          break;
        }
        if (!pickyAboutXWing) return done(puzzle);
        // Read as hints will see it: the order squeezes are tried in depends on region labels.
        // Only the classic squeezes: with more, a layout that stalled could now count as
        // needing an X-wing and be kept, and the puzzle an old link names would change.
        const reasoning = solveLogically(puzzle.regions, CLASSIC_FAMILIES);
        xWingBudget -= reasoning.steps;
        // One that stalls even after its X-wing would leave hints to reveal a star.
        if (reasoning.solved && needsXWing(reasoning)) return done(puzzle);
        first ??= puzzle;
        if (xWingBudget <= 0) return done(first);
        break;
      }
      const [rival, ...others] = check.solutions.filter((solution) =>
        solution.some(([r, c]) => !at(answer, r, c)),
      );
      // A small grid's check may also list a second rival; it is left for the next check.
      // One too slow to check (`gaveUp`) has no rival listed, so it counts as a dead end.
      if (rival) path.push({ regions, rival });
      const next = nextLayout(path, answer, random, levelWork);
      if (closest && levelWork?.ranOut) return done(closest.puzzle);
      if (!next) break;
      regions =
        size >= MANY_RIVALS_SIZE
          ? breakRivals(next, others, path, answer, random, levelWork)
          : next;
    }
  }
  const fallback = closest?.puzzle ?? first;
  if (fallback) return done(fallback);
  throw new Error("puzzle_generation_failed");
}

import { offersLevel } from "@/game/levels";
import { type Grade, gradeOf, LEVELS, type Level, needsXWing, solveLogically } from "@/game/logic";
import { at, inGrid, makeGrid, type Position, type Puzzle } from "@/game/puzzle";
import { type Random, seededRandom, shuffle } from "@/game/random";
import { solutionGrid, solve } from "@/game/solver";
import { ALL_FAMILIES, CLASSIC_FAMILIES } from "@/game/squeeze";
import { spend, type Work } from "@/game/work";

const SIDES = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

function besideCells(size: number, [row, col]: Position): Position[] {
  return SIDES.map(([dr, dc]) => [row + dr, col + dc] as const).filter(([r, c]) =>
    inGrid(size, r, c),
  );
}

/** A random answer: one star per row and column, none touching. Row `i`'s star is `[i, col]`. */
export function randomStars(size: number, random: Random): Position[] {
  const columns: number[] = [];
  const used = new Set<number>();
  const place = (row: number): boolean => {
    if (row === size) return true;
    const options = Array.from({ length: size }, (_, col) => col).filter(
      (col) => !used.has(col) && (row === 0 || Math.abs(col - (columns[row - 1] as number)) > 1),
    );
    shuffle(options, random);
    for (const col of options) {
      columns.push(col);
      used.add(col);
      if (place(row + 1)) return true;
      columns.pop();
      used.delete(col);
    }
    return false;
  };
  place(0);
  return columns.map((col, row) => [row, col] as const);
}

/** Grows one region around each star, a cell at a time, smallest region first, so every
 * region holds exactly one of the stars. Null when the regions come out lopsided. */
export function growRegions(size: number, stars: Position[], random: Random): number[][] | null {
  const grid = makeGrid(size, -1);
  const regionSizes = Array<number>(size).fill(1);
  const frontiers = stars.map((star, region) => {
    (grid[star[0]] as number[])[star[1]] = region;
    return besideCells(size, star);
  });

  let assigned = size;
  let grew = true;
  while (assigned < size * size && grew) {
    grew = false;
    const order = Array.from({ length: size }, (_, region) => region);
    shuffle(order, random);
    order.sort((a, b) => (regionSizes[a] as number) - (regionSizes[b] as number));
    for (const region of order) {
      const frontier = frontiers[region] as Position[];
      shuffle(frontier, random);
      for (let cell = frontier.pop(); cell; cell = frontier.pop()) {
        if (at(grid, ...cell) !== -1) continue;
        (grid[cell[0]] as number[])[cell[1]] = region;
        regionSizes[region] = (regionSizes[region] as number) + 1;
        assigned++;
        grew = true;
        frontier.push(...besideCells(size, cell).filter((next) => at(grid, ...next) === -1));
        break;
      }
    }
  }

  return balanced(grid) ? grid : null;
}

/** False when a region is too small or too big, or too many regions lie in one row or column:
 * either makes a dull puzzle. */
function balanced(regions: number[][]): boolean {
  const size = regions.length;
  const maxRegionSize = Math.ceil(size * 1.8);
  return (
    smallRegions(regions).length === 0 &&
    regionSizes(regions).every((count) => count <= maxRegionSize) &&
    !tooManyFlatRegions(regions)
  );
}

function regionSizes(regions: number[][]): number[] {
  const sizes = Array<number>(regions.length).fill(0);
  for (const line of regions) {
    for (const region of line) sizes[region] = (sizes[region] ?? 0) + 1;
  }
  return sizes;
}

/** The fewest cells a region may have. From 14 × 14 up, repairs can't keep regions that big
 * within the step budget, so those grids settle for 4. */
function minRegionSize(size: number): number {
  return size >= 14 ? 4 : Math.max(3, Math.floor(size * 0.6));
}

/** The regions too small to make a good puzzle. */
function smallRegions(regions: number[][]): number[] {
  const min = minRegionSize(regions.length);
  return regionSizes(regions).flatMap((count, region) => (count < min ? [region] : []));
}

/** A region within one row or column gives its star away too easily; big grids may keep a
 * few, or generation slows down a lot. */
function tooManyFlatRegions(regions: number[][]): boolean {
  const size = regions.length;
  const rows = Array.from({ length: size }, () => new Set<number>());
  const cols = Array.from({ length: size }, () => new Set<number>());
  regions.forEach((line, row) => {
    line.forEach((region, col) => {
      rows[region]?.add(row);
      cols[region]?.add(col);
    });
  });
  const flat = rows.filter((span, region) => span.size <= 1 || (cols[region]?.size ?? 0) <= 1);
  const allowed = size <= 6 ? 0 : size <= 9 ? 1 : Math.floor(size * 0.15);
  return flat.length > allowed;
}

/** A new layout where `rival` is no longer a solution, or null when no small change does it
 * and leaves the layout balanced. One of its star cells (one that isn't a star of the answer)
 * moves into a neighbouring region, so its old region has no rival star; when that leaves the
 * old region too small, it takes up to `MAX_REFILLS` bordering cells back from its neighbours.
 * Every region keeps exactly one star of the answer. Each layout it makes is charged to `work`
 * (see `chargeLayouts`); when `work` runs out it gives up with null. */
function breakRival(
  regions: number[][],
  answer: boolean[][],
  rival: Position[],
  random: Random,
  work?: Work,
): number[][] | null {
  const repairs = (layout: number[][]) => !solves(layout, rival) && balanced(layout);
  const cells = rival.filter(([row, col]) => !at(answer, row, col));
  shuffle(cells, random);
  for (const cell of cells) {
    const from = at(regions, ...cell);
    for (const to of neighbourRegions(regions, cell, random)) {
      if (!chargeLayouts(work, regions.length, 1)) return null;
      let layout = moveCell(regions, answer, cell, to);
      if (repairs(layout)) return layout;
      for (let refill = 0; refill < MAX_REFILLS; refill++) {
        const options = refills(layout, answer, from, cell, random, work);
        if (work?.ranOut) return null;
        const repaired = options.find(repairs);
        if (repaired) return repaired;
        // Keep refilling only from neighbours that can spare the cell.
        const spared = options.find((option) =>
          smallRegions(option).every((region) => region === from),
        );
        if (!spared) break;
        layout = spared;
      }
    }
  }
  return null;
}

/** Charges `work`, when there is one, for `count` layouts made. Copying a layout and checking
 * it is connected and balanced takes about as long as a solver step per four cells. */
function chargeLayouts(work: Work | undefined, size: number, count: number): boolean {
  return !work || spend(work, count * Math.ceil((size * size) / 4));
}

/** True when `stars`, one per row and column and none touching, also has one per region. */
function solves(regions: number[][], stars: Position[]): boolean {
  return new Set(stars.map((star) => at(regions, ...star))).size === regions.length;
}

/** Breaks each of `rivals` that is still a solution of `regions`, one after another,
 * recording each on `path` so a later dead end can step back to it. Stops at the first rival
 * no balanced change breaks; the next check finds what is left. */
function breakRivals(
  regions: number[][],
  rivals: Position[][],
  path: RivalledLayout[],
  answer: boolean[][],
  random: Random,
  work?: Work,
): number[][] {
  let layout = regions;
  for (const rival of rivals) {
    if (!solves(layout, rival)) continue;
    const next = breakRival(layout, answer, rival, random, work);
    if (!next) break;
    path.push({ regions: layout, rival });
    layout = next;
  }
  return layout;
}

/** Every layout where `region` takes one bordering cell from a neighbour, in random order.
 * `moved` and the answer's stars stay where they are. None when `work` can't pay for them. */
function refills(
  regions: number[][],
  answer: boolean[][],
  region: number,
  moved: Position,
  random: Random,
  work?: Work,
): number[][][] {
  const cells = borderCells(regions, answer, region, moved, random);
  if (!chargeLayouts(work, regions.length, cells.length)) return [];
  return cells.map((cell) => moveCell(regions, answer, cell, region));
}

/** The regions beside `cell` other than its own, in random order. */
function neighbourRegions(regions: number[][], cell: Position, random: Random): number[] {
  const own = at(regions, ...cell);
  const found = new Set(besideCells(regions.length, cell).map((next) => at(regions, ...next)));
  found.delete(own);
  const list = [...found];
  shuffle(list, random);
  return list;
}

/** Cells outside `region` that border it, other than `except` and the answer's stars, in
 * random order. */
function borderCells(
  regions: number[][],
  answer: boolean[][],
  region: number,
  except: Position,
  random: Random,
): Position[] {
  const size = regions.length;
  const seen = new Set<number>([except[0] * size + except[1]]);
  const found: Position[] = [];
  regions.forEach((line, row) => {
    line.forEach((value, col) => {
      if (value !== region) return;
      for (const next of besideCells(size, [row, col])) {
        const id = next[0] * size + next[1];
        if (seen.has(id) || at(regions, ...next) === region || at(answer, ...next)) continue;
        seen.add(id);
        found.push(next);
      }
    });
  });
  shuffle(found, random);
  return found;
}

/** A layout and the other solution it still has. */
interface RivalledLayout {
  regions: number[][];
  rival: Position[];
}

/** Breaks the newest rival on `path`; where no balanced change can, steps back and breaks the
 * one before it another way. Null when the whole path is a dead end. */
function nextLayout(
  path: RivalledLayout[],
  answer: boolean[][],
  random: Random,
  work?: Work,
): number[][] | null {
  for (let step = path.at(-1); step; step = path.at(-1)) {
    const next = breakRival(step.regions, answer, step.rival, random, work);
    if (next) return next;
    if (work?.ranOut) return null;
    path.pop();
  }
  return null;
}

/** A copy of `regions` with `cell` given to region `to`, along with any piece of its old
 * region the move cuts off from that region's answer star, so regions stay in one piece. */
function moveCell(regions: number[][], answer: boolean[][], cell: Position, to: number) {
  const size = regions.length;
  const from = at(regions, ...cell);
  const moved = regions.map((line) => [...line]);
  (moved[cell[0]] as number[])[cell[1]] = to;
  const kept = reachable(moved, answerStarOf(moved, answer, from));
  moved.forEach((line, row) => {
    line.forEach((region, col) => {
      if (region === from && !kept.has(row * size + col)) line[col] = to;
    });
  });
  return moved;
}

function answerStarOf(regions: number[][], answer: boolean[][], region: number): Position {
  const size = regions.length;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (at(answer, row, col) && at(regions, row, col) === region) return [row, col];
    }
  }
  throw new Error("region_without_star");
}

/** The cells of `start`'s region connected to it, as `row * size + col`. */
function reachable(regions: number[][], start: Position): Set<number> {
  const size = regions.length;
  const region = at(regions, ...start);
  const seen = new Set([start[0] * size + start[1]]);
  const queue: Position[] = [start];
  for (let next = queue.pop(); next; next = queue.pop()) {
    for (const cell of besideCells(size, next)) {
      const id = cell[0] * size + cell[1];
      if (at(regions, ...cell) === region && !seen.has(id)) {
        seen.add(id);
        queue.push(cell);
      }
    }
  }
  return seen;
}

/** Renumbers regions at random, so a region's colour says nothing about where its star is. */
function relabel(regions: number[][], random: Random): number[][] {
  const labels = Array.from({ length: regions.length }, (_, i) => i);
  shuffle(labels, random);
  return regions.map((line) => line.map((region) => labels[region] as number));
}

// Solver steps: roughly a thousand take a millisecond on a laptop.
const STEPS_PER_CHECK = 200_000;
const totalSteps = (size: number) => (size <= 12 ? 5_000_000 : 40_000_000);
const MAX_LAYOUTS = 500;
const MAX_REFILLS = 3;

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

import { at, inGrid, makeGrid, type Position, type Puzzle } from "@/game/puzzle";
import { type Random, seededRandom, shuffle } from "@/game/random";
import { solutionGrid, solve } from "@/game/solver";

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

  const minRegionSize = Math.max(3, Math.floor(size * 0.6));
  const maxRegionSize = Math.ceil(size * 1.8);
  if (regionSizes.some((count) => count < minRegionSize || count > maxRegionSize)) return null;
  return tooManyFlatRegions(grid) ? null : grid;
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

/** Moves one of `rival`'s star cells (one that isn't a star of the answer) into a
 * neighbouring region. Its old region then has no rival star, so the rival stops being a
 * solution, while every region keeps exactly one star of the answer. Any piece of the old
 * region cut off from its answer star moves along, so regions stay in one piece. False when
 * no rival star borders another region. */
function breakRival(regions: number[][], answer: boolean[][], rival: Position[], random: Random) {
  const size = regions.length;
  const cells = rival.filter(([row, col]) => !at(answer, row, col));
  shuffle(cells, random);
  for (const cell of cells) {
    const from = at(regions, ...cell);
    const targets = besideCells(size, cell)
      .map((next) => at(regions, ...next))
      .filter((next) => next !== from);
    const to = targets[Math.floor(random() * targets.length)];
    if (to === undefined) continue;
    (regions[cell[0]] as number[])[cell[1]] = to;
    const kept = reachable(regions, answerStarOf(regions, answer, from));
    regions.forEach((line, row) => {
      line.forEach((region, col) => {
        if (region === from && !kept.has(row * size + col)) line[col] = to;
      });
    });
    return true;
  }
  return false;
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

/** Makes a puzzle with exactly one solution; the same size and seed always give the same
 * puzzle. It picks an answer, grows regions around its stars, then reshapes the regions
 * until no other solution is left. Throws when the step budget runs out first. */
export function generatePuzzle(size: number, seed: number): Puzzle {
  const random = seededRandom(seed);
  let budget = totalSteps(size);

  for (let layout = 0; layout < MAX_LAYOUTS && budget > 0; layout++) {
    const stars = randomStars(size, random);
    const regions = growRegions(size, stars, random);
    if (!regions) continue;
    const answer = solutionGrid(size, stars);

    for (let repair = 0; repair < size * size && budget > 0; repair++) {
      const { solutions, steps, gaveUp } = solve(regions, Math.min(STEPS_PER_CHECK, budget));
      budget -= steps;
      if (gaveUp) break;
      if (solutions.length === 1) {
        return { size, seed, regions: relabel(regions, random), solution: answer };
      }
      const rival = solutions.find((solution) => solution.some(([r, c]) => !at(answer, r, c)));
      if (!rival || !breakRival(regions, answer, rival, random)) break;
    }
  }
  throw new Error("puzzle_generation_failed");
}

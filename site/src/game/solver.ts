import { makeGrid, type Position } from "@/game/puzzle";

export interface Solutions {
  /** Up to two solutions, each a star per row in row order. */
  solutions: Position[][];
  /** Search nodes visited, for budgeting. */
  steps: number;
  /** The step budget ran out; `solutions` is then empty. */
  gaveUp: boolean;
}

/** Finds up to two solutions of a region layout, giving up after `maxSteps` search nodes. A
 * step budget rather than a time limit, so a layout gets the same answer on any machine.
 *
 * Each node fills in every forced star (a row, column or region with one open cell left),
 * then branches on the row, column or region with the fewest open cells. */
export function solve(regions: number[][], maxSteps = Number.POSITIVE_INFINITY): Solutions {
  const size = regions.length;
  const cellCount = size * size;
  // Units are the rows, then the columns, then the regions: lists of cell indexes.
  const units: number[][] = Array.from({ length: size * 3 }, () => []);
  const unitsOf: number[][] = [];
  const blocks: number[][] = [];
  for (let cell = 0; cell < cellCount; cell++) {
    const row = Math.floor(cell / size);
    const col = cell % size;
    const region = (regions[row] as number[])[col] as number;
    const own = [row, size + col, size * 2 + region];
    for (const unit of own) units[unit]?.push(cell);
    unitsOf.push(own);
  }
  // The cells a star rules out: its row, column, region and the eight around it.
  for (let cell = 0; cell < cellCount; cell++) {
    const row = Math.floor(cell / size);
    const col = cell % size;
    const ruled = new Set<number>();
    for (const unit of unitsOf[cell] as number[])
      for (const other of units[unit] as number[]) ruled.add(other);
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (r >= 0 && r < size && c >= 0 && c < size) ruled.add(r * size + c);
      }
    }
    ruled.delete(cell);
    blocks.push([...ruled]);
  }

  const solutions: Position[][] = [];
  let steps = 0;
  let gaveUp = false;

  function place(open: Uint8Array, done: Uint8Array, stars: number[], cell: number): void {
    stars.push(cell);
    open[cell] = 0;
    for (const unit of unitsOf[cell] as number[]) done[unit] = 1;
    for (const other of blocks[cell] as number[]) open[other] = 0;
  }

  /** Fills in forced stars. Returns false on a contradiction. */
  function propagate(open: Uint8Array, done: Uint8Array, stars: number[]): boolean {
    let changed = true;
    while (changed) {
      changed = false;
      for (let unit = 0; unit < units.length; unit++) {
        if (done[unit]) continue;
        let only = -1;
        let count = 0;
        for (const cell of units[unit] as number[]) {
          if (open[cell]) {
            count++;
            only = cell;
            if (count > 1) break;
          }
        }
        if (count === 0) return false;
        if (count === 1) {
          place(open, done, stars, only);
          changed = true;
        }
      }
    }
    return true;
  }

  function search(open: Uint8Array, done: Uint8Array, stars: number[]): void {
    if (gaveUp || solutions.length >= 2) return;
    steps++;
    if (steps > maxSteps) {
      gaveUp = true;
      return;
    }
    if (!propagate(open, done, stars)) return;
    if (stars.length === size) {
      solutions.push(
        stars
          .map((cell) => [Math.floor(cell / size), cell % size] as const)
          .sort((a, b) => a[0] - b[0]),
      );
      return;
    }
    let best = -1;
    let bestCount = Number.POSITIVE_INFINITY;
    for (let unit = 0; unit < units.length; unit++) {
      if (done[unit]) continue;
      let count = 0;
      for (const cell of units[unit] as number[]) count += open[cell] as number;
      if (count < bestCount) {
        best = unit;
        bestCount = count;
      }
    }
    for (const cell of units[best] as number[]) {
      if (!open[cell]) continue;
      const nextOpen = open.slice();
      const nextDone = done.slice();
      const nextStars = [...stars];
      place(nextOpen, nextDone, nextStars, cell);
      search(nextOpen, nextDone, nextStars);
      // Later branches of this unit may assume this cell has no star.
      open[cell] = 0;
      if (gaveUp || solutions.length >= 2) return;
    }
  }

  search(new Uint8Array(cellCount).fill(1), new Uint8Array(units.length), []);
  return gaveUp ? { solutions: [], steps, gaveUp } : { solutions, steps, gaveUp };
}

/** How many solutions a region layout has: 0, 1, or 2 meaning two or more. */
export function countSolutions(regions: number[][]): number {
  return solve(regions).solutions.length;
}

export function solutionGrid(size: number, stars: readonly Position[]): boolean[][] {
  const grid = makeGrid(size, false);
  for (const [row, col] of stars) (grid[row] as boolean[])[col] = true;
  return grid;
}

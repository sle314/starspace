import { at, makeGrid, type Position } from "@/game/puzzle";
import { ALL_FAMILIES, findSqueeze, isClassic, type SqueezeFamily } from "@/game/squeeze";
import { spend, type Work } from "@/game/work";

/** How hard a puzzle is: the hardest step reasoning needs, among the steps hints explain. */
export const LEVELS = ["easy", "medium", "hard"] as const;
export type Level = (typeof LEVELS)[number];
/** A level, or "beyond" for a layout reasoning can't finish, where a hint reveals a star. */
export type Grade = Level | "beyond";

/** How far reasoning alone gets on a layout: whether it finds every star, the squeezes (see
 * `findSqueeze`) it needed on the way, in order, and its work, for budgeting. */
export interface LogicalSolve {
  solved: boolean;
  squeezes: SqueezeFamily[];
  /** The cells the simple deductions looked at. */
  steps: number;
  /** The unit groups the squeeze search looked at, kept apart so that `steps`, which budgets
   * the puzzles old links name, stays as it always was. */
  squeezeSteps: number;
  /** It stopped at its step limit, so `solved` is false whatever the layout would need. */
  gaveUp: boolean;
}

/** Solves `regions` with the deductions hints explain: a star where a row, column or region
 * has one open cell left; a cross where a star would leave a row, column or region with no
 * open cell; a cross beside a region whose star is confined to one row or column; and, only
 * when those stall, a squeeze. It stops when nothing applies, or before its work (`steps` and
 * `squeezeSteps` together) would pass `maxSteps`. */
export function solveLogically(
  regions: number[][],
  families: readonly SqueezeFamily[],
  maxSteps = Number.POSITIVE_INFINITY,
): LogicalSolve {
  const size = regions.length;
  const open = makeGrid(size, true);
  const stars: Position[] = [];
  const squeezes: SqueezeFamily[] = [];
  const work: Work = { steps: 0 };
  const squeezeWork: Work = { steps: 0 };
  const result = (solved: boolean): LogicalSolve => ({
    solved,
    squeezes,
    steps: work.steps,
    squeezeSteps: squeezeWork.steps,
    gaveUp: Boolean(work.ranOut || squeezeWork.ranOut),
  });
  for (;;) {
    if (stars.length === size) return result(true);
    work.limit = maxSteps - squeezeWork.steps;
    // Up to four passes over the cells; crossing out blockers adds its own extra looks.
    if (!spend(work, 4 * size * size)) return result(false);
    if (placeSingle(open, regions, stars)) continue;
    if (crossBlockers(open, regions, work)) continue;
    if (work.ranOut) return result(false);
    if (crossBesideConfinedRegion(open, regions)) continue;
    squeezeWork.limit = maxSteps - work.steps;
    const squeeze = findSqueeze(open, regions, families, squeezeWork);
    if (!squeeze) return result(false);
    for (const [row, col] of squeeze.cells) (open[row] as boolean[])[col] = false;
    squeezes.push(squeeze.family);
  }
}

/** Easy needs no squeeze, medium only the classic ones, hard any other. */
export function gradeOf({ solved, squeezes }: LogicalSolve): Grade {
  if (!solved) return "beyond";
  if (squeezes.length === 0) return "easy";
  return squeezes.every(isClassic) ? "medium" : "hard";
}

export function gradePuzzle(regions: number[][]): Grade {
  return gradeOf(solveLogically(regions, ALL_FAMILIES));
}

/** True when reasoning stalled at a point where only an X-wing (two rows confined to two
 * columns, or two columns to two rows) got it further: no other squeeze applied there. */
export function needsXWing({ squeezes }: LogicalSolve): boolean {
  return squeezes.some(
    ({ units, lines, count }) =>
      count === 2 &&
      ((units === "row" && lines === "column") || (units === "column" && lines === "row")),
  );
}

/** The ids of a cell's row, column and region: rows are 0…size-1, then columns, then regions. */
function unitsOf(regions: number[][], [row, col]: Position): [number, number, number] {
  const size = regions.length;
  return [row, size + col, 2 * size + at(regions, row, col)];
}

/** The cells a star in `cell` rules out, `cell` included. */
function ruledOutBy(regions: number[][], cell: Position): Position[] {
  const size = regions.length;
  const [row, col] = cell;
  const region = at(regions, row, col);
  const cells: Position[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const near = Math.abs(r - row) <= 1 && Math.abs(c - col) <= 1;
      if (r === row || c === col || near || at(regions, r, c) === region) cells.push([r, c]);
    }
  }
  return cells;
}

function openCounts(open: boolean[][], regions: number[][]): number[] {
  const counts = Array<number>(regions.length * 3).fill(0);
  open.forEach((line, row) => {
    line.forEach((isOpen, col) => {
      if (!isOpen) return;
      for (const unit of unitsOf(regions, [row, col])) counts[unit] = (counts[unit] as number) + 1;
    });
  });
  return counts;
}

/** Puts a star in the one open cell of a row, column or region that has only one. */
function placeSingle(open: boolean[][], regions: number[][], stars: Position[]): boolean {
  const counts = openCounts(open, regions);
  for (let row = 0; row < open.length; row++) {
    for (let col = 0; col < open.length; col++) {
      if (!at(open, row, col)) continue;
      if (!unitsOf(regions, [row, col]).some((unit) => counts[unit] === 1)) continue;
      for (const [r, c] of ruledOutBy(regions, [row, col])) (open[r] as boolean[])[c] = false;
      stars.push([row, col]);
      return true;
    }
  }
  return false;
}

/** Crosses out each open cell whose star would leave another row, column or region with no
 * open cell; stops early when `work` runs out. */
function crossBlockers(open: boolean[][], regions: number[][], work: Work): boolean {
  const size = regions.length;
  const counts = openCounts(open, regions);
  let crossed = false;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (!at(open, row, col)) continue;
      const own = new Set(unitsOf(regions, [row, col]));
      const lost = new Map<number, number>();
      const ruledOut = ruledOutBy(regions, [row, col]);
      if (!spend(work, ruledOut.length)) return crossed;
      const blocks = ruledOut.some((cell) => {
        if (!at(open, ...cell)) return false;
        return unitsOf(regions, cell).some((unit) => {
          if (own.has(unit)) return false;
          const count = (lost.get(unit) ?? 0) + 1;
          lost.set(unit, count);
          return count === counts[unit];
        });
      });
      if (blocks) {
        (open[row] as boolean[])[col] = false;
        crossed = true;
      }
    }
  }
  return crossed;
}

/** Where a region's open cells all lie in one row (or column), crosses out the rest of it. */
function crossBesideConfinedRegion(open: boolean[][], regions: number[][]): boolean {
  const size = regions.length;
  let crossed = false;
  for (let region = 0; region < size; region++) {
    const cells: Position[] = [];
    open.forEach((line, row) => {
      line.forEach((isOpen, col) => {
        if (isOpen && at(regions, row, col) === region) cells.push([row, col]);
      });
    });
    const [first] = cells;
    if (!first) continue;
    const inRow = cells.every(([row]) => row === first[0]);
    const inColumn = cells.every(([, col]) => col === first[1]);
    for (let i = 0; i < size; i++) {
      const targets: Position[] = [];
      if (inRow) targets.push([first[0], i]);
      if (inColumn) targets.push([i, first[1]]);
      for (const [row, col] of targets) {
        if (at(open, row, col) && at(regions, row, col) !== region) {
          (open[row] as boolean[])[col] = false;
          crossed = true;
        }
      }
    }
  }
  return crossed;
}

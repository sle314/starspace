import { at, type Position } from "@/game/puzzle";
import { spend, type Work } from "@/game/work";

/** The three ways a grid splits into `size` parts that each hold one star. */
export type Partition = "row" | "column" | "region";

/** A kind of squeeze: `count` parts of one partition (`units`) whose open cells all lie in
 * `count` parts of another (`lines`). */
export interface SqueezeFamily {
  units: Partition;
  lines: Partition;
  count: number;
}

export interface Squeeze {
  family: SqueezeFamily;
  /** The rows, columns or regions whose stars can only go in `lines`, in order. */
  units: number[];
  /** The rows, columns or regions that hold those stars, in order. */
  lines: number[];
  /** The other open cells in `lines`, which can't hold a star. */
  cells: Position[];
}

/** Two regions in two rows or columns, and the X-wing (two rows in two columns, or two
 * columns in two rows): the squeezes hints have always known. Region squeezes come first, as
 * the commoner step, so an X-wing is only offered (and a puzzle only counts as needing one)
 * when nothing else does the work. */
export const CLASSIC_FAMILIES: readonly SqueezeFamily[] = [
  { units: "region", lines: "row", count: 2 },
  { units: "region", lines: "column", count: 2 },
  { units: "row", lines: "column", count: 2 },
  { units: "column", lines: "row", count: 2 },
];

const PAIRS: readonly Pick<SqueezeFamily, "units" | "lines">[] = [
  { units: "region", lines: "row" },
  { units: "region", lines: "column" },
  { units: "row", lines: "column" },
  { units: "column", lines: "row" },
  { units: "row", lines: "region" },
  { units: "column", lines: "region" },
];

/** Every squeeze hints teach, after the classic ones so those keep coming first: rows or
 * columns confined to two regions, then every pairing with three units, then with four. */
export const ALL_FAMILIES: readonly SqueezeFamily[] = [
  ...CLASSIC_FAMILIES,
  { units: "row", lines: "region", count: 2 },
  { units: "column", lines: "region", count: 2 },
  ...PAIRS.map((pair) => ({ ...pair, count: 3 })),
  ...PAIRS.map((pair) => ({ ...pair, count: 4 })),
];

/** Whether a squeeze is one of the classic kinds. */
export function isClassic(family: SqueezeFamily): boolean {
  return CLASSIC_FAMILIES.some(
    (classic) =>
      classic.units === family.units &&
      classic.lines === family.lines &&
      classic.count === family.count,
  );
}

function partOf(partition: Partition, [row, col]: Position, regions: number[][]): number {
  if (partition === "row") return row;
  if (partition === "column") return col;
  return at(regions, row, col);
}

/** The first squeeze of `families`, tried in order, that rules out an open cell, or null.
 * `open` marks where a star could still go. `count` units that each need a star, with every
 * open cell of them in the same `count` lines, use up those lines' stars, so nothing else in
 * the lines can have one. `work.steps` grows by the unit groups looked at, for budgeting; when
 * it reaches `work.limit` the search stops with null. */
export function findSqueeze(
  open: boolean[][],
  regions: number[][],
  families: readonly SqueezeFamily[],
  work: Work = { steps: 0 },
): Squeeze | null {
  const size = open.length;
  const openCells: Position[] = [];
  open.forEach((line, row) => {
    line.forEach((isOpen, col) => {
      if (isOpen) openCells.push([row, col]);
    });
  });
  for (const family of families) {
    const unitOf = (cell: Position) => partOf(family.units, cell, regions);
    const lineOf = (cell: Position) => partOf(family.lines, cell, regions);
    // Bit `l` of a unit's mask is set when the unit has an open cell in line `l`.
    const masks = Array<number>(size).fill(0);
    for (const cell of openCells) {
      const index = unitOf(cell);
      masks[index] = (masks[index] as number) | (1 << lineOf(cell));
    }
    const candidates = masks.flatMap((mask, unit) =>
      mask !== 0 && bitCount(mask) <= family.count ? [unit] : [],
    );
    const found = firstGroup(candidates, masks, family.count, work, (units, lines) => {
      const cells = openCells.filter(
        (cell) => !units.includes(unitOf(cell)) && (lines & (1 << lineOf(cell))) !== 0,
      );
      return cells.length > 0 ? cells : null;
    });
    if (found) return { family, ...found };
  }
  return null;
}

/** The first group of `count` candidate units, in order, whose masks together cover exactly
 * `count` lines and for which `ruledOut` finds cells. */
function firstGroup(
  candidates: number[],
  masks: number[],
  count: number,
  work: Work,
  ruledOut: (units: number[], lines: number) => Position[] | null,
): Omit<Squeeze, "family"> | null {
  const group: number[] = [];
  const search = (from: number, covered: number): Omit<Squeeze, "family"> | null => {
    if (!spend(work, 1)) return null;
    if (group.length === count) {
      if (bitCount(covered) !== count) return null;
      const cells = ruledOut(group, covered);
      return cells ? { units: [...group], lines: linesOf(covered), cells } : null;
    }
    for (let index = from; index < candidates.length; index++) {
      const unit = candidates[index] as number;
      const next = covered | (masks[unit] as number);
      if (bitCount(next) > count) continue;
      group.push(unit);
      const found = search(index + 1, next);
      group.pop();
      if (found) return found;
    }
    return null;
  };
  return search(0, 0);
}

function bitCount(mask: number): number {
  let count = 0;
  for (let rest = mask; rest; rest &= rest - 1) count++;
  return count;
}

function linesOf(mask: number): number[] {
  const lines: number[] = [];
  for (let line = 0; mask >> line; line++) if (mask & (1 << line)) lines.push(line);
  return lines;
}

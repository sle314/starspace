import { at, type Position } from "@/game/puzzle";

/** Which lines two units are confined to: two rows to two columns (an X-wing), two columns to
 * two rows, or two regions to two rows or to two columns. */
export type SqueezeKind = "rows" | "columns" | "regionsInRows" | "regionsInColumns";

export interface Squeeze {
  kind: SqueezeKind;
  /** The two rows, columns or regions whose stars can only go in `lines`. */
  units: [number, number];
  /** The two columns (for `rows`) or rows (for the others) that hold those two stars. */
  lines: [number, number];
  /** The other open cells in `lines`, which can't hold a star. */
  cells: Position[];
}

// Region squeezes first: they are the commoner step, so an X-wing is only offered (and a
// puzzle only counts as needing one) when nothing else does the work.
const FAMILIES: {
  kind: SqueezeKind;
  unit: (cell: Position, regions: number[][]) => number;
  line: (cell: Position) => number;
}[] = [
  { kind: "regionsInRows", unit: (cell, regions) => at(regions, ...cell), line: ([row]) => row },
  {
    kind: "regionsInColumns",
    unit: (cell, regions) => at(regions, ...cell),
    line: ([, col]) => col,
  },
  { kind: "rows", unit: ([row]) => row, line: ([, col]) => col },
  { kind: "columns", unit: ([, col]) => col, line: ([row]) => row },
];

/** The first squeeze that rules out an open cell, or null. `open` marks where a star could
 * still go. Two units that each need a star, with every open cell of both in the same two
 * lines, use up those lines' two stars, so nothing else in the two lines can have one. */
export function findSqueeze(open: boolean[][], regions: number[][]): Squeeze | null {
  const size = open.length;
  const openCells: Position[] = [];
  open.forEach((line, row) => {
    line.forEach((isOpen, col) => {
      if (isOpen) openCells.push([row, col]);
    });
  });
  for (const { kind, unit, line } of FAMILIES) {
    // Bit `l` of a unit's mask is set when the unit has an open cell in line `l`.
    const masks = Array<number>(size).fill(0);
    for (const cell of openCells) {
      const index = unit(cell, regions);
      masks[index] = (masks[index] as number) | (1 << line(cell));
    }
    for (let a = 0; a < size; a++) {
      for (let b = a + 1; b < size; b++) {
        const maskA = masks[a] as number;
        const maskB = masks[b] as number;
        const both = maskA | maskB;
        if (maskA === 0 || maskB === 0 || bitCount(both) !== 2) continue;
        const cells = openCells.filter((cell) => {
          const owner = unit(cell, regions);
          return owner !== a && owner !== b && (both & (1 << line(cell))) !== 0;
        });
        if (cells.length > 0) return { kind, units: [a, b], lines: linesOf(both), cells };
      }
    }
  }
  return null;
}

function bitCount(mask: number): number {
  let count = 0;
  for (let rest = mask; rest; rest &= rest - 1) count++;
  return count;
}

function linesOf(mask: number): [number, number] {
  const first = Math.clz32(mask & -mask) ^ 31;
  const second = 31 - Math.clz32(mask);
  return [first, second];
}

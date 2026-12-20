import { at, type Position, touches } from "@/game/puzzle";
import { type CellState, starsOf } from "@/game/rules";
import { findSqueeze, type SqueezeKind } from "@/game/squeeze";

/** Why a hint follows; each kind has a message under `board.hints` in messages/en.json. */
export type HintKind =
  | "misplacedTouching"
  | "misplacedRow"
  | "misplacedColumn"
  | "misplacedRegion"
  | "misplaced"
  | "wouldEmptyRow"
  | "wouldEmptyColumn"
  | "wouldEmptyRegion"
  | "onlyCellInRow"
  | "onlyCellInColumn"
  | "onlyCellInRegion"
  | "regionInRow"
  | "regionInColumn"
  | "xWingRows"
  | "xWingColumns"
  | "regionsInRows"
  | "regionsInColumns"
  | "reveal";

export interface Hint {
  row: number;
  col: number;
  action: "star" | "cross";
  kind: HintKind;
  /** Rows, columns and regions the message names, counted from 1 as players count them. */
  values: Record<string, number>;
}

interface Placed {
  rows: Set<number>;
  cols: Set<number>;
  regions: Set<number>;
  stars: Position[];
}

/** The next step a player can take, with the reasoning behind it, or null when solved.
 * Simple deductions come first; if none applies, it reveals a star of the solution. */
export function getHint(
  grid: CellState[][],
  solution: boolean[][],
  regions: number[][],
): Hint | null {
  const stars = starsOf(grid);
  const placed: Placed = {
    rows: new Set(stars.map(([row]) => row)),
    cols: new Set(stars.map(([, col]) => col)),
    regions: new Set(stars.map(([row, col]) => at(regions, row, col))),
    stars,
  };
  return (
    misplacedStar(solution, regions, placed) ??
    crossedSolutionCell(grid, solution) ??
    crossByElimination(grid, regions, placed) ??
    onlyCellLeft(grid, regions, placed) ??
    regionInOneLine(grid, regions, placed) ??
    squeeze(grid, regions, placed) ??
    revealStar(grid, solution)
  );
}

function cells(size: number): Position[] {
  return Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size] as const);
}

function hint(
  [row, col]: Position,
  action: Hint["action"],
  kind: HintKind,
  values: Record<string, number> = {},
): Hint {
  return { row, col, action, kind, values: { row: row + 1, col: col + 1, ...values } };
}

function misplacedStar(solution: boolean[][], regions: number[][], { stars }: Placed): Hint | null {
  const wrong = stars.find(([row, col]) => !at(solution, row, col));
  if (!wrong) return null;
  const [row, col] = wrong;
  // Explains with the first rule it breaks against another star, as a player would check.
  for (const other of stars) {
    if (other[0] === row && other[1] === col) continue;
    if (touches(other, wrong)) {
      return hint(wrong, "cross", "misplacedTouching", {
        otherRow: other[0] + 1,
        otherCol: other[1] + 1,
      });
    }
    if (other[0] === row) return hint(wrong, "cross", "misplacedRow");
    if (other[1] === col) return hint(wrong, "cross", "misplacedColumn");
    if (at(regions, other[0], other[1]) === at(regions, row, col)) {
      return hint(wrong, "cross", "misplacedRegion", { region: at(regions, row, col) + 1 });
    }
  }
  return hint(wrong, "cross", "misplaced");
}

/** A player's cross on a star of the solution would mislead every deduction after it. */
function crossedSolutionCell(grid: CellState[][], solution: boolean[][]): Hint | null {
  const cell = cells(grid.length).find(
    ([r, c]) => at(solution, r, c) && at(grid, r, c) === "cross",
  );
  return cell ? hint(cell, "star", "reveal") : null;
}

/** Whether a star could still go in this cell, given the stars already placed. */
function open(grid: CellState[][], regions: number[][], placed: Placed, cell: Position) {
  const [row, col] = cell;
  return (
    at(grid, row, col) === "empty" &&
    !placed.rows.has(row) &&
    !placed.cols.has(col) &&
    !placed.regions.has(at(regions, row, col)) &&
    !placed.stars.some((star) => touches(star, cell))
  );
}

function crossByElimination(grid: CellState[][], regions: number[][], placed: Placed) {
  for (const cell of cells(grid.length)) {
    if (!open(grid, regions, placed, cell)) continue;
    const blocked = wouldBlock(grid, regions, placed, cell);
    if (blocked) return hint(cell, "cross", blocked.kind, blocked.values);
  }
  return null;
}

/** What would be left with nowhere for its star if one went in `cell`, or null. */
function wouldBlock(
  grid: CellState[][],
  regions: number[][],
  placed: Placed,
  cell: Position,
): { kind: HintKind; values: Record<string, number> } | null {
  const size = grid.length;
  const [row, col] = cell;
  const region = at(regions, row, col);
  const candidate = ([r, c]: Position) =>
    at(grid, r, c) === "empty" &&
    r !== row &&
    c !== col &&
    at(regions, r, c) !== region &&
    !placed.rows.has(r) &&
    !placed.cols.has(c) &&
    !placed.regions.has(at(regions, r, c)) &&
    !touches(cell, [r, c]);
  const all = cells(size);

  for (let r = 0; r < size; r++) {
    if (r === row || placed.rows.has(r)) continue;
    if (!all.some((p) => p[0] === r && candidate(p))) {
      return { kind: "wouldEmptyRow", values: { blockedRow: r + 1 } };
    }
  }
  for (let c = 0; c < size; c++) {
    if (c === col || placed.cols.has(c)) continue;
    if (!all.some((p) => p[1] === c && candidate(p))) {
      return { kind: "wouldEmptyColumn", values: { blockedCol: c + 1 } };
    }
  }
  for (const other of new Set(regions.flat())) {
    if (other === region || placed.regions.has(other)) continue;
    if (!all.some((p) => at(regions, ...p) === other && candidate(p))) {
      return { kind: "wouldEmptyRegion", values: { blockedRegion: other + 1 } };
    }
  }
  return null;
}

/** Cells where a star could still go, for every region that has none yet. */
function regionCandidates(grid: CellState[][], regions: number[][], placed: Placed) {
  const byRegion = new Map<number, Position[]>();
  for (const cell of cells(grid.length)) {
    if (!open(grid, regions, placed, cell)) continue;
    const region = at(regions, ...cell);
    byRegion.set(region, [...(byRegion.get(region) ?? []), cell]);
  }
  return byRegion;
}

function onlyCellLeft(grid: CellState[][], regions: number[][], placed: Placed): Hint | null {
  const size = grid.length;
  const openCells = cells(size).filter((cell) => open(grid, regions, placed, cell));
  for (let row = 0; row < size; row++) {
    if (placed.rows.has(row)) continue;
    const inRow = openCells.filter(([r]) => r === row);
    if (inRow.length === 1) return hint(inRow[0] as Position, "star", "onlyCellInRow");
  }
  for (let col = 0; col < size; col++) {
    if (placed.cols.has(col)) continue;
    const inColumn = openCells.filter(([, c]) => c === col);
    if (inColumn.length === 1) return hint(inColumn[0] as Position, "star", "onlyCellInColumn");
  }
  for (const [region, candidates] of regionCandidates(grid, regions, placed)) {
    if (candidates.length === 1) {
      return hint(candidates[0] as Position, "star", "onlyCellInRegion", { region: region + 1 });
    }
  }
  return null;
}

/** When a region's star can only go in one row (or column), nothing else in that row can
 * have a star. */
function regionInOneLine(grid: CellState[][], regions: number[][], placed: Placed) {
  const size = grid.length;
  for (const [region, candidates] of regionCandidates(grid, regions, placed)) {
    if (candidates.length <= 1) continue;
    const rows = new Set(candidates.map(([row]) => row));
    const cols = new Set(candidates.map(([, col]) => col));
    const values = { region: region + 1 };
    if (rows.size === 1) {
      const row = candidates[0]?.[0] as number;
      for (let col = 0; col < size; col++) {
        if (
          at(regions, row, col) !== region &&
          at(grid, row, col) === "empty" &&
          !placed.cols.has(col)
        ) {
          return hint([row, col], "cross", "regionInRow", values);
        }
      }
    }
    if (cols.size === 1) {
      const col = candidates[0]?.[1] as number;
      for (let row = 0; row < size; row++) {
        if (
          at(regions, row, col) !== region &&
          at(grid, row, col) === "empty" &&
          !placed.rows.has(row)
        ) {
          return hint([row, col], "cross", "regionInColumn", values);
        }
      }
    }
  }
  return null;
}

const SQUEEZE_KINDS: Record<SqueezeKind, HintKind> = {
  rows: "xWingRows",
  columns: "xWingColumns",
  regionsInRows: "regionsInRows",
  regionsInColumns: "regionsInColumns",
};

/** Two rows, columns or regions whose stars can only go in the same two lines, which leaves
 * no star for the lines' other cells. Named as the message counts them: from 1, in order. */
function squeeze(grid: CellState[][], regions: number[][], placed: Placed): Hint | null {
  const openGrid = grid.map((line, row) =>
    line.map((_, col) => open(grid, regions, placed, [row, col])),
  );
  const found = findSqueeze(openGrid, regions);
  const [cell] = found?.cells ?? [];
  if (!found || !cell) return null;
  const [unitA, unitB] = found.units;
  const [lineA, lineB] = found.lines;
  const units: Record<string, number> = found.kind.startsWith("regions")
    ? { region: unitA + 1, otherRegion: unitB + 1 }
    : { unitA: unitA + 1, unitB: unitB + 1 };
  return hint(cell, "cross", SQUEEZE_KINDS[found.kind], {
    ...units,
    lineA: lineA + 1,
    lineB: lineB + 1,
  });
}

function revealStar(grid: CellState[][], solution: boolean[][]): Hint | null {
  const cell = cells(grid.length).find(([r, c]) => at(solution, r, c) && at(grid, r, c) !== "star");
  return cell ? hint(cell, "star", "reveal") : null;
}

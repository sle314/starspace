import type { Board } from "@/game/board";
import type { Hint, HintKind } from "@/game/hints";
import { at, type Position, type Puzzle } from "@/game/puzzle";
import type { CellState } from "@/game/rules";
import type { Translate } from "@/i18n";

/** Which sides of a cell border another region (or the grid's edge), drawn thicker. */
export interface Edges {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

/** Which corner of the grid a cell fills, if any; the grid's corners are rounded. */
export type GridCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export interface CellView {
  key: string;
  row: number;
  col: number;
  region: number;
  edges: Edges;
  corner: GridCorner | null;
  state: CellState;
  conflict: boolean;
  hinted: boolean;
  /** Drawn in the first cell of each region (reading order), so hints can name regions. */
  regionNumber: number | null;
  /** The region's number is the one the shown hint names. */
  regionNamed: boolean;
  /** Only the focused cell is in the tab order; arrow keys move between cells. */
  tabIndex: 0 | -1;
  label: string;
}

type StateKey = "empty" | "cross" | "star" | "autoCross" | "conflict";
export type BoardText = Translate<
  "cell" | "cellHinted" | `state.${StateKey}` | `hints.${HintKind}`
>;

const STATE_KEYS: Record<CellState, StateKey> = {
  empty: "empty",
  cross: "cross",
  star: "star",
  "auto-cross": "autoCross",
};

export function cellKey([row, col]: Position): string {
  return `${row}-${col}`;
}

/** Where a key moves focus from `cell` on a size × size board, or null for other keys. */
export function focusTarget(key: string, [row, col]: Position, size: number): Position | null {
  const last = size - 1;
  if (key === "ArrowUp") return [Math.max(0, row - 1), col];
  if (key === "ArrowDown") return [Math.min(last, row + 1), col];
  if (key === "ArrowLeft") return [row, Math.max(0, col - 1)];
  if (key === "ArrowRight") return [row, Math.min(last, col + 1)];
  if (key === "Home") return [row, 0];
  if (key === "End") return [row, last];
  return null;
}

/** The key of each region's first cell in reading order, where its number is drawn. */
export function regionNumberCells(regions: number[][]): Set<string> {
  const firsts = new Map<number, string>();
  regions.forEach((line, row) => {
    line.forEach((region, col) => {
      if (!firsts.has(region)) firsts.set(region, cellKey([row, col]));
    });
  });
  return new Set(firsts.values());
}

export function cellEdges(regions: number[][], row: number, col: number): Edges {
  const region = at(regions, row, col);
  const differs = (r: number, c: number) => regions[r]?.[c] !== region;
  return {
    top: differs(row - 1, col),
    right: differs(row, col + 1),
    bottom: differs(row + 1, col),
    left: differs(row, col - 1),
  };
}

export function gridCorner(row: number, col: number, size: number): GridCorner | null {
  const last = size - 1;
  const vertical = row === 0 ? "top" : row === last ? "bottom" : null;
  const horizontal = col === 0 ? "left" : col === last ? "right" : null;
  return vertical && horizontal ? `${vertical}-${horizontal}` : null;
}

/** Everything the board shows, worked out from the puzzle and the player's progress. */
export function boardView(
  puzzle: Puzzle,
  board: Board,
  hint: Hint | null,
  focused: Position,
  t: BoardText,
) {
  const numbered = regionNumberCells(puzzle.regions);
  const namedRegion = hint?.values.region ?? hint?.values.blockedRegion;
  const cells: CellView[] = puzzle.regions.flatMap((line, row) =>
    line.map((region, col) => {
      const key = cellKey([row, col]);
      const state = at(board.grid, row, col);
      const conflict = at(board.conflicts, row, col);
      const hinted = hint?.row === row && hint.col === col;
      const stateText = t(`state.${conflict ? "conflict" : STATE_KEYS[state]}`);
      return {
        key,
        row,
        col,
        region,
        edges: cellEdges(puzzle.regions, row, col),
        corner: gridCorner(row, col, puzzle.size),
        state,
        conflict,
        hinted,
        regionNumber: numbered.has(key) ? region + 1 : null,
        regionNamed: namedRegion === region + 1,
        tabIndex: focused[0] === row && focused[1] === col ? 0 : -1,
        label: t(hinted ? "cellHinted" : "cell", {
          row: row + 1,
          col: col + 1,
          region: region + 1,
          state: stateText,
        }),
      };
    }),
  );
  return {
    size: puzzle.size,
    cells,
    solved: board.solved,
    moves: board.moves,
    hintText: hint ? t(`hints.${hint.kind}`, hint.values) : null,
  };
}

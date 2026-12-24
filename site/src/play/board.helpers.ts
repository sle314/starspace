import { type Board, crossCells, restart, tapCell, undo } from "@/game/board";
import type { Hint, HintKind, HintValue } from "@/game/hints";
import type { Level } from "@/game/logic";
import { at, type Position, type Puzzle } from "@/game/puzzle";
import type { CellState } from "@/game/rules";
import { locale, type Translate } from "@/i18n";
import { formatElapsed } from "@/play/stopwatch.helpers";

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
  /** The cell is in a region the shown hint names, which the board highlights. */
  inNamedRegion: boolean;
  /** Only the focused cell is in the tab order; arrow keys move between cells. */
  tabIndex: 0 | -1;
  label: string;
}

type StateKey = "empty" | "cross" | "star" | "autoCross" | "conflict";
export type BoardText = Translate<
  | "title"
  | "titleLevel"
  | "cell"
  | "cellHinted"
  | "solvedStats"
  | "solvedIn"
  | `state.${StateKey}`
  | `hints.${HintKind}`
>;

const STATE_KEYS: Record<CellState, StateKey> = {
  empty: "empty",
  cross: "cross",
  star: "star",
  "auto-cross": "autoCross",
};

export type BoardAction =
  | { type: "tap"; row: number; col: number }
  | { type: "cross"; from: Board; cells: readonly Position[] }
  | { type: "undo" }
  | { type: "restart" };

/** The board once the player has done `action` on it. */
export function boardAfter(board: Board, regions: number[][], action: BoardAction): Board {
  if (action.type === "tap") return tapCell(board, regions, action.row, action.col);
  // Worked out from the board the drag began on, so the whole drag stays one move.
  if (action.type === "cross") return crossCells(action.from, regions, action.cells);
  if (action.type === "undo") return undo(board, regions);
  return restart(board);
}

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

/** The cell under a point on a size × size grid drawn in `box`, or null outside it. */
export function cellAt(
  x: number,
  y: number,
  box: { left: number; top: number; width: number; height: number },
  size: number,
): Position | null {
  const row = Math.floor(((y - box.top) / box.height) * size);
  const col = Math.floor(((x - box.left) / box.width) * size);
  return row >= 0 && row < size && col >= 0 && col < size ? [row, col] : null;
}

/** A drag's path once the pointer is over `cell`. A pointer can skip cells between two
 * moves when it is quick, so with `fillGap` the cells on a straight line from the last one
 * join too; without it (the pointer came back from outside the grid) only `cell` does.
 * Returns `path` itself while the pointer stays on its last cell. */
export function extendPath(
  path: readonly Position[],
  cell: Position,
  fillGap: boolean,
): readonly Position[] {
  const last = path.at(-1);
  if (!last) return [cell];
  const [fromRow, fromCol] = last;
  const steps = Math.max(Math.abs(cell[0] - fromRow), Math.abs(cell[1] - fromCol));
  if (steps === 0) return path;
  if (!fillGap) return [...path, cell];
  const between = Array.from({ length: steps }, (_, index): Position => {
    const share = (index + 1) / steps;
    return [
      Math.round(fromRow + (cell[0] - fromRow) * share),
      Math.round(fromCol + (cell[1] - fromCol) * share),
    ];
  });
  return [...path, ...between];
}

/** How long after a drag ends a click is still the drag's own: touch browsers may send it
 * well after the finger lifts. */
export const DRAG_CLICK_MS = 500;

/** Whether a click is the one a drag that ended at `dragEnd` sends, so not a tap. */
export function isDragClick(dragEnd: number | null, now: number): boolean {
  return dragEnd !== null && now - dragEnd < DRAG_CLICK_MS;
}

const LIST = new Intl.ListFormat(locale, { type: "conjunction" });

/** A hint's values as its message reads them, a list of numbers in words ("2, 4, and 5"). */
export function hintMessageValues(
  values: Record<string, HintValue>,
): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      typeof value === "number" ? value : LIST.format(value.map(String)),
    ]),
  );
}

/** The regions, counted from 1, that a hint's message names, which the board highlights. */
export function namedRegions(values: Record<string, HintValue>): number[] {
  return (["region", "blockedRegion", "otherRegion", "regions"] as const).flatMap((key) => {
    const value = values[key];
    if (value === undefined) return [];
    return typeof value === "number" ? [value] : [...value];
  });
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

/** The level a board's title names: the grade its puzzle has, which falls short of (or
 * beyond) the level asked for when the search settled for the closest it made; none when
 * hints can't finish it, or it was made without a level. */
export function titleLevel({ level, grade }: Puzzle): Level | undefined {
  if (grade === undefined) return level;
  return grade === "beyond" ? undefined : grade;
}

/** Everything the board shows, worked out from the puzzle and the player's progress. */
export function boardView(
  puzzle: Puzzle,
  board: Board,
  hint: Hint | null,
  focused: Position,
  elapsed: number,
  t: BoardText,
) {
  const highlighted = namedRegions(hint?.values ?? {});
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
        inNamedRegion: highlighted.includes(region + 1),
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
  const time = formatElapsed(elapsed);
  const { size } = puzzle;
  const level = titleLevel(puzzle);
  return {
    size,
    title: level ? t("titleLevel", { size, level }) : t("title", { size }),
    cells,
    solved: board.solved,
    moves: board.moves,
    time,
    solvedStats: t("solvedStats", { time, count: board.moves }),
    solvedAnnouncement: board.solved ? t("solvedIn", { time, count: board.moves }) : "",
    hintText: hint ? t(`hints.${hint.kind}`, hintMessageValues(hint.values)) : null,
  };
}

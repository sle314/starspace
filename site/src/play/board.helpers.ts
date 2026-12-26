import { type Board, crossCells, restart, tapCell, undo } from "@/game/board";
import type { Hint, HintKind, HintValue } from "@/game/hints";
import type { Level } from "@/game/levels";
import { at, inGrid, type Position, type Puzzle, samePosition } from "@/game/puzzle";
import { type CellState, nextMark } from "@/game/rules";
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
  /** The cell is in a region the shown hint names, or a lesson step points at it. */
  highlighted: boolean;
  /** For a highlighted cell, which sides face a cell outside the highlighted group (or the
   * grid's edge), drawn white so the group stands out; null when not highlighted. */
  highlightEdges: Edges | null;
  /** The key of the tap a lesson step just refused on the cell, new for each refusal so the
   * cell shakes again; null when none. */
  refused: number | null;
  /** Only the focused cell is in the tab order; arrow keys move between cells. */
  tabIndex: 0 | -1;
  label: string;
}

type StateKey = "empty" | "cross" | "star" | "autoCross" | "conflict";
export type BoardText = Translate<
  | "title"
  | "titleLevel"
  | "grid"
  | "cell"
  | "cellHinted"
  | "cellHighlighted"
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
  | { type: "restart" }
  // Only a lesson sets a board outright, to go back a step.
  | { type: "restore"; board: Board };

/** The board once the player has done `action` on it. */
export function boardAfter(board: Board, regions: number[][], action: BoardAction): Board {
  if (action.type === "tap") return tapCell(board, regions, action.row, action.col);
  // Worked out from the board the drag began on, so the whole drag stays one move.
  if (action.type === "cross") return crossCells(action.from, regions, action.cells);
  if (action.type === "undo") return undo(board, regions);
  if (action.type === "restore") return action.board;
  return restart(board);
}

/** What a lesson step lets the board do: only `cells` react, and only toward `goal` (null: no
 * cell reacts, the step is read). `hint` shows as the board's hint; `spot`, a cell the step
 * tells the others in relation to, gets the hint's ring; `focus`, when the step changes
 * (`id`), takes the keyboard focus. */
export interface BoardGuide {
  id: string;
  cells: readonly Position[];
  goal: "cross" | "star" | null;
  hint: Hint | null;
  spot: Position | null;
  focus: Position | null;
}

/** What a board shows of a guide: the cells it points at, whether they are to be marked, its
 * spot, and the cell whose tap it just refused, with that refusal's key. */
export interface GuideView {
  cells: readonly Position[];
  marking: boolean;
  spot: Position | null;
  refused: { cell: Position; key: number } | null;
}

/** Why a guided board refuses a tap: the step is only read, the cell isn't one it points at,
 * or the tap would make the wrong mark there. */
export type Refusal = "read" | "elsewhere" | "wrongMark";

const includesCell = (cells: readonly Position[], cell: Position) =>
  cells.some((other) => samePosition(other, cell));

/** Why `guide` refuses a tap on `cell`, or null when it allows it. A tap is judged by the
 * state it leaves: on the way to a star, the cross in between is progress. */
export function guideRefusal(
  guide: BoardGuide,
  grid: CellState[][],
  cell: Position,
): Refusal | null {
  if (!guide.goal) return "read";
  if (!includesCell(guide.cells, cell)) return "elsewhere";
  const next = nextMark(at(grid, ...cell));
  const allowed = guide.goal === "cross" ? next === "cross" : next === "cross" || next === "star";
  return allowed ? null : "wrongMark";
}

/** Whether a press may start a drag: always on the play board, and on a guided one only when
 * the step asks for crosses, so a tap that slides a little still counts as a tap. */
export function dragAllowed(guide: BoardGuide | null): boolean {
  return guide === null || guide.goal === "cross";
}

/** The cells of a drag's path a guided board crosses out: the step's own, when it asks for crosses. */
export function guidedPath(guide: BoardGuide, path: readonly Position[]): Position[] {
  return guide.goal === "cross" ? path.filter((cell) => includesCell(guide.cells, cell)) : [];
}

/** Whether every cell a step points at shows its goal, however it got there: taps, a drag or
 * the keyboard. A cell a star rules out counts as crossed. */
export function guideDone(guide: BoardGuide, grid: CellState[][]): boolean {
  if (!guide.goal) return false;
  const wanted: CellState[] = guide.goal === "star" ? ["star"] : ["cross", "auto-cross"];
  return guide.cells.every((cell) => wanted.includes(at(grid, ...cell)));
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
  return inGrid(size, row, col) ? [row, col] : null;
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

export type HintTranslate = Translate<`hints.${HintKind}`>;

/** A hint's message, its lists of numbers in words ("2, 4, and 5"). */
export function hintText(hint: Hint, t: HintTranslate): string {
  const values = Object.fromEntries(
    Object.entries(hint.values).map(([key, value]) => [
      key,
      typeof value === "number" ? value : LIST.format(value.map(String)),
    ]),
  );
  return t(`hints.${hint.kind}`, values);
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
  return edgesOf((r, c) => regions[r]?.[c] === region, row, col);
}

/** Which sides of a cell face a cell `inside` says is outside its group, or the grid's edge. */
export function edgesOf(
  inside: (row: number, col: number) => boolean,
  row: number,
  col: number,
): Edges {
  const differs = (r: number, c: number) => !inside(r, c);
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

/** Every cell as the board draws it, worked out from the puzzle and the player's marks. */
export function boardCells(
  puzzle: Puzzle,
  board: Board,
  hint: Hint | null,
  focused: Position,
  t: BoardText,
  guide: GuideView = { cells: [], marking: false, spot: null, refused: null },
): CellView[] {
  const named = namedRegions(hint?.values ?? {});
  const lit = (row: number, col: number) => {
    const region = puzzle.regions[row]?.[col];
    if (region === undefined) return false;
    return includesCell(guide.cells, [row, col]) || named.includes(region + 1);
  };
  return puzzle.regions.flatMap((line, row) =>
    line.map((region, col) => {
      const cell = [row, col] as const;
      const state = at(board.grid, row, col);
      const conflict = at(board.conflicts, row, col);
      const guided = includesCell(guide.cells, cell);
      const ringed =
        (hint !== null && samePosition([hint.row, hint.col], cell)) ||
        (guide.spot !== null && samePosition(guide.spot, cell));
      // Cells a step asks the player to mark get the hint's ring, so they stand out most.
      const hinted = ringed || (guide.marking && guided);
      const highlighted = lit(row, col);
      const stateText = t(`state.${conflict ? "conflict" : STATE_KEYS[state]}`);
      return {
        key: cellKey(cell),
        row,
        col,
        region,
        edges: cellEdges(puzzle.regions, row, col),
        corner: gridCorner(row, col, puzzle.size),
        state,
        conflict,
        hinted,
        highlighted,
        highlightEdges: highlighted ? edgesOf(lit, row, col) : null,
        refused: guide.refused && samePosition(guide.refused.cell, cell) ? guide.refused.key : null,
        tabIndex: samePosition(focused, cell) ? 0 : -1,
        label: t(ringed ? "cellHinted" : guided ? "cellHighlighted" : "cell", {
          row: row + 1,
          col: col + 1,
          region: region + 1,
          state: stateText,
        }),
      };
    }),
  );
}

/** The board's title, counts and messages: what changes with the clock, without the cells. */
export function boardView(
  puzzle: Puzzle,
  board: Board,
  hint: Hint | null,
  elapsed: number,
  t: BoardText,
) {
  const time = formatElapsed(elapsed);
  const { size } = puzzle;
  const level = titleLevel(puzzle);
  return {
    title: level ? t("titleLevel", { size, level }) : t("title", { size }),
    solved: board.solved,
    moves: board.moves,
    time,
    solvedStats: t("solvedStats", { time, count: board.moves }),
    solvedAnnouncement: board.solved ? t("solvedIn", { time, count: board.moves }) : "",
    hintText: hint ? hintText(hint, t) : null,
  };
}

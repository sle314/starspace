import { at, makeGrid, type Position } from "@/game/puzzle";
import {
  type CellState,
  findConflicts,
  isSolved,
  nextMark,
  withAutoCrosses,
  withoutAutoCrosses,
} from "@/game/rules";

/** A puzzle in play: what the player has marked, and what follows from it. */
export interface Board {
  grid: CellState[][];
  conflicts: boolean[][];
  solved: boolean;
  moves: number;
  /** Earlier grids of the player's own marks, newest last, for undo. */
  history: CellState[][][];
  /** The cell the last tap crossed out: a star tapped there next joins that move, for undo. */
  crossed: Position | null;
}

export function newBoard(size: number): Board {
  return {
    grid: makeGrid<CellState>(size, "empty"),
    conflicts: makeGrid(size, false),
    solved: false,
    moves: 0,
    history: [],
    crossed: null,
  };
}

function settle(marks: CellState[][], regions: number[][]) {
  const grid = withAutoCrosses(marks, regions);
  return { grid, conflicts: findConflicts(grid, regions), solved: isSolved(grid, regions) };
}

/** Advances one cell through empty → cross → star → empty. */
export function tapCell(board: Board, regions: number[][], row: number, col: number): Board {
  if (board.solved) return board;
  const marks = withoutAutoCrosses(board.grid);
  const line = marks[row] as CellState[];
  const next = nextMark(at(board.grid, row, col));
  const joinsCross = next === "star" && board.crossed?.[0] === row && board.crossed[1] === col;
  const before = marks.map((cells) => [...cells]);
  line[col] = next;
  return {
    ...settle(marks, regions),
    moves: board.moves + 1,
    history: joinsCross ? board.history : [...board.history, before],
    crossed: next === "cross" ? [row, col] : null,
  };
}

/** Crosses out each of `cells` the player left empty, as one move that undo takes back.
 * Stars, crosses and cells a star rules out stay as they are. */
export function crossCells(board: Board, regions: number[][], cells: readonly Position[]): Board {
  const fresh = cells.filter(([row, col]) => at(board.grid, row, col) === "empty");
  if (board.solved || fresh.length === 0) return board;
  const marks = withoutAutoCrosses(board.grid);
  const before = marks.map((line) => [...line]);
  for (const [row, col] of fresh) (marks[row] as CellState[])[col] = "cross";
  return {
    ...settle(marks, regions),
    moves: board.moves + 1,
    history: [...board.history, before],
    crossed: null,
  };
}

export function undo(board: Board, regions: number[][]): Board {
  const previous = board.history.at(-1);
  if (board.solved || !previous) return board;
  return {
    ...settle(previous, regions),
    moves: board.moves + 1,
    history: board.history.slice(0, -1),
    crossed: null,
  };
}

/** Clears every mark, as one move that undo takes back. */
export function restart(board: Board): Board {
  const marks = withoutAutoCrosses(board.grid);
  if (board.solved || marks.flat().every((state) => state === "empty")) return board;
  return { ...newBoard(marks.length), moves: board.moves + 1, history: [...board.history, marks] };
}

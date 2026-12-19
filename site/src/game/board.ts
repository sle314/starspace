import { makeGrid } from "@/game/puzzle";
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
}

export function newBoard(size: number): Board {
  return {
    grid: makeGrid<CellState>(size, "empty"),
    conflicts: makeGrid(size, false),
    solved: false,
    moves: 0,
    history: [],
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
  const next = nextMark(line[col] as CellState);
  // A star takes two taps; one undo takes back both, so the stored grid is the one before
  // the cross.
  const before = marks.map((cells) => [...cells]);
  if (next === "star") (before[row] as CellState[])[col] = "empty";
  line[col] = next;
  return {
    ...settle(marks, regions),
    moves: board.moves + 1,
    history: [...board.history, before],
  };
}

export function undo(board: Board, regions: number[][]): Board {
  const previous = board.history.at(-1);
  if (board.solved || !previous) return board;
  return {
    ...settle(previous, regions),
    moves: board.moves + 1,
    history: board.history.slice(0, -1),
  };
}

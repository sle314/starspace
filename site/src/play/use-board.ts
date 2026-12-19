import { useEffect, useReducer, useState } from "react";
import { type Board, newBoard, tapCell, undo } from "@/game/board";
import { getHint, type Hint } from "@/game/hints";
import type { Puzzle } from "@/game/puzzle";
import { type BoardText, boardView } from "@/play/board.helpers";

const HINT_SHOWN_MS = 6000;

type Action = { type: "tap"; row: number; col: number } | { type: "undo" } | { type: "reset" };

export function useBoard(puzzle: Puzzle, t: BoardText) {
  const [board, dispatch] = useReducer(
    (current: Board, action: Action): Board => {
      if (action.type === "tap") return tapCell(current, puzzle.regions, action.row, action.col);
      if (action.type === "undo") return undo(current, puzzle.regions);
      return newBoard(puzzle.size);
    },
    puzzle.size,
    newBoard,
  );
  const [hint, setHint] = useState<Hint | null>(null);

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(null), HINT_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [hint]);

  return {
    ...boardView(puzzle, board, hint, t),
    tap: (row: number, col: number) => dispatch({ type: "tap", row, col }),
    undo: () => dispatch({ type: "undo" }),
    reset: () => dispatch({ type: "reset" }),
    showHint: () => {
      if (!board.solved) setHint(getHint(board.grid, puzzle.solution, puzzle.regions));
    },
  };
}

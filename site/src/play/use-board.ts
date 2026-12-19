import { type KeyboardEvent, useEffect, useReducer, useRef, useState } from "react";
import { type Board, newBoard, restart, tapCell, undo } from "@/game/board";
import { getHint, type Hint } from "@/game/hints";
import type { Position, Puzzle } from "@/game/puzzle";
import { type BoardText, boardView, cellKey, focusTarget } from "@/play/board.helpers";

const HINT_SHOWN_MS = 6000;

type Action = { type: "tap"; row: number; col: number } | { type: "undo" } | { type: "restart" };

export function useBoard(puzzle: Puzzle, t: BoardText) {
  const [board, dispatch] = useReducer(
    (current: Board, action: Action): Board => {
      if (action.type === "tap") return tapCell(current, puzzle.regions, action.row, action.col);
      if (action.type === "undo") return undo(current, puzzle.regions);
      return restart(current);
    },
    puzzle.size,
    newBoard,
  );
  const [hint, setHint] = useState<Hint | null>(null);
  // A new key per shown hint replaces its text, so asking again announces it again.
  const [hintKey, setHintKey] = useState(0);
  const [focused, setFocused] = useState<Position>([0, 0]);
  const cellElements = useRef(new Map<string, HTMLButtonElement>());
  const nextButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(null), HINT_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [hint]);

  // The board replaces the menu or the last board, whose focused button is gone.
  useEffect(() => {
    cellElements.current.get(cellKey([0, 0]))?.focus();
  }, []);

  useEffect(() => {
    if (board.solved) nextButton.current?.focus();
  }, [board.solved]);

  const act = (action: Action) => {
    setHint(null);
    dispatch(action);
  };

  return {
    ...boardView(puzzle, board, hint, focused, t),
    hintKey,
    nextButton,
    registerCell: (row: number, col: number, element: HTMLButtonElement | null) => {
      if (element) cellElements.current.set(cellKey([row, col]), element);
      else cellElements.current.delete(cellKey([row, col]));
    },
    moveFocus: (row: number, col: number, event: KeyboardEvent) => {
      const target = focusTarget(event.key, [row, col], puzzle.size);
      if (!target) return;
      event.preventDefault();
      setFocused(target);
      cellElements.current.get(cellKey(target))?.focus();
    },
    tap: (row: number, col: number) => {
      setFocused([row, col]);
      act({ type: "tap", row, col });
    },
    undo: () => act({ type: "undo" }),
    restart: () => act({ type: "restart" }),
    showHint: () => {
      if (board.solved) return;
      setHint(getHint(board.grid, puzzle.solution, puzzle.regions));
      setHintKey((key) => key + 1);
    },
  };
}

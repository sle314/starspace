import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { type Board, newBoard } from "@/game/board";
import { getHint, type Hint } from "@/game/hints";
import { at, type Position, type Puzzle } from "@/game/puzzle";
import {
  type BoardAction,
  type BoardText,
  boardAfter,
  boardView,
  cellAt,
  cellKey,
  extendPath,
  focusTarget,
  isDragClick,
} from "@/play/board.helpers";
import { useStopwatch } from "@/play/use-stopwatch";

/** A press on the grid that may become a drag: the board it began on, the cells passed, and
 * what stops it hearing the press end. */
interface Drag {
  pointer: number;
  from: Board;
  path: readonly Position[];
  /** Whether the last move was over the grid; a path back in from outside isn't filled in. */
  inGrid: boolean;
  stopListening: AbortController;
}

export function useBoard(puzzle: Puzzle, t: BoardText) {
  const [board, dispatch] = useReducer(
    (current: Board, action: BoardAction) => boardAfter(current, puzzle.regions, action),
    puzzle.size,
    newBoard,
  );
  const stopwatch = useStopwatch();
  // Each Start over that undo can still take back: how deep the undo history was after it,
  // and the time it set aside.
  const restarts = useRef<{ depth: number; counted: number }[]>([]);
  const [hint, setHint] = useState<Hint | null>(null);
  // A new key per shown hint replaces its text, so asking again announces it again.
  const [hintKey, setHintKey] = useState(0);
  const [focused, setFocused] = useState<Position>([0, 0]);
  const cellElements = useRef(new Map<string, HTMLButtonElement>());
  const nextButton = useRef<HTMLButtonElement>(null);
  const drag = useRef<Drag | null>(null);
  // Whether the drag under way has crossed anything out, and when the last one that did
  // ended: the browser still sends a click for it, which must not also tap a cell.
  const painting = useRef(false);
  const dragEnd = useRef<number | null>(null);

  // The board replaces the menu or the last board, whose focused button is gone.
  useEffect(() => {
    cellElements.current.get(cellKey([0, 0]))?.focus();
    return () => drag.current?.stopListening.abort();
  }, []);

  useEffect(() => {
    if (board.solved) nextButton.current?.focus();
  }, [board.solved]);

  // A hint describes the board it was asked on, so it stays until the board changes. The
  // clock starts with the first mark, so time spent reading the board first is not counted.
  const act = (action: BoardAction) => {
    // The drag's crosses are worked out from the board it began on, which this changes.
    if (action.type !== "cross") endDrag();
    setHint(null);
    const next = boardAfter(board, puzzle.regions, action);
    if (action.type === "tap" || action.type === "cross") stopwatch.mark();
    // Start over sets the clock to zero; undoing it gives the time back.
    if (action.type === "restart" && next !== board) {
      restarts.current.push({ depth: next.history.length, counted: stopwatch.setAside() });
    }
    const restart = restarts.current.at(-1);
    if (action.type === "undo" && next !== board && restart?.depth === board.history.length) {
      restarts.current.pop();
      stopwatch.giveBack(restart.counted);
    }
    // Stopped here, at the solving move, rather than once the solved board is drawn.
    if (!board.solved && next.solved) stopwatch.stop();
    dispatch(action);
  };

  function endDrag() {
    drag.current?.stopListening.abort();
    drag.current = null;
    if (painting.current) dragEnd.current = performance.now();
    painting.current = false;
  }

  /** Ends a drag as if it never happened: back to the board it began on, no move made. */
  function cancelDrag() {
    const current = drag.current;
    if (!current) return;
    // Crossing out no cells from that board gives it back as it was.
    if (painting.current) dispatch({ type: "cross", from: current.from, cells: [] });
    endDrag();
  }

  return {
    ...boardView(puzzle, board, hint, focused, stopwatch.elapsed, t),
    hintKey,
    nextButton,
    registerCell: (row: number, col: number, element: HTMLButtonElement | null) => {
      if (element) cellElements.current.set(cellKey([row, col]), element);
      else cellElements.current.delete(cellKey([row, col]));
    },
    moveFocus: (row: number, col: number, event: KeyboardEvent) => {
      dragEnd.current = null;
      const target = focusTarget(event.key, [row, col], puzzle.size);
      if (!target) return;
      event.preventDefault();
      setFocused(target);
      cellElements.current.get(cellKey(target))?.focus();
    },
    tap: (row: number, col: number) => {
      if (painting.current) return;
      if (isDragClick(dragEnd.current, performance.now())) {
        dragEnd.current = null;
        return;
      }
      setFocused([row, col]);
      act({ type: "tap", row, col });
    },
    /** A press on an empty or crossed cell starts a drag that crosses out the cells it passes. */
    startDrag: (event: PointerEvent<HTMLElement>) => {
      // A second finger means a pinch, not a drag: the drag's crosses go.
      if (!event.isPrimary) {
        cancelDrag();
        return;
      }
      if (board.solved || event.button !== 0) return;
      dragEnd.current = null;
      const box = event.currentTarget.getBoundingClientRect();
      const cell = cellAt(event.clientX, event.clientY, box, puzzle.size);
      if (!cell || at(board.grid, ...cell) === "star") return;
      drag.current?.stopListening.abort();
      const pointer = event.pointerId;
      const stopListening = new AbortController();
      // On the window, as a press let go off the grid before the drag began is never the grid's.
      const ifOurs = (then: () => void) => (ended: globalThis.PointerEvent) => {
        if (ended.pointerId === pointer) then();
      };
      window.addEventListener("pointerup", ifOurs(endDrag), { signal: stopListening.signal });
      window.addEventListener("pointercancel", ifOurs(cancelDrag), {
        signal: stopListening.signal,
      });
      drag.current = { pointer, from: board, path: [cell], inGrid: true, stopListening };
    },
    moveDrag: (event: PointerEvent<HTMLElement>) => {
      const current = drag.current;
      if (current?.pointer !== event.pointerId) return;
      // Let go outside the browser window, where not even the window hears it: a hover must
      // not paint.
      if (event.buttons === 0) {
        endDrag();
        return;
      }
      const box = event.currentTarget.getBoundingClientRect();
      const cell = cellAt(event.clientX, event.clientY, box, puzzle.size);
      const cameBack = !current.inGrid;
      current.inGrid = cell !== null;
      if (!cell) return;
      const path = extendPath(current.path, cell, !cameBack);
      if (path === current.path) return;
      if (!painting.current) {
        // Keeps the moves coming to the grid when the pointer leaves it, or a touch began on a cell.
        event.currentTarget.setPointerCapture(event.pointerId);
        painting.current = true;
      }
      current.path = path;
      act({ type: "cross", from: current.from, cells: path });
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

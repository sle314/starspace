import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { type Board, newBoard } from "@/game/board";
import { getHint, type Hint } from "@/game/hints";
import type { Position, Puzzle } from "@/game/puzzle";
import {
  type BoardAction,
  type BoardGuide,
  type BoardText,
  boardAfter,
  boardCells,
  boardView,
  cellKey,
  focusTarget,
  guideRefusal,
  type Refusal,
} from "@/play/board.helpers";
import type { GridView } from "@/play/puzzle-grid";
import { useGridDrag } from "@/play/use-grid-drag";
import { useStopwatch } from "@/play/use-stopwatch";
import { useStableCallback } from "@/shared/use-stable-callback";

/** A puzzle in play. With a `guide`, a lesson step decides which taps count (see `BoardGuide`)
 * and where the focus goes; without one, it is the play board. */
export function useBoard(puzzle: Puzzle, t: BoardText, guide: BoardGuide | null = null) {
  const [board, setBoard] = useState(() => newBoard(puzzle.size));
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
  // The last tap a guide refused, with a new key each time so its reason is announced again.
  const [refusal, setRefusal] = useState<{ cell: Position; reason: Refusal; key: number } | null>(
    null,
  );
  const guided = guide !== null;
  const guidedAtStart = useRef(guided);

  // The board replaces the menu or the last board, whose focused button is gone. A guide
  // places the focus itself.
  useEffect(() => {
    if (!guidedAtStart.current) cellElements.current.get(cellKey([0, 0]))?.focus();
  }, []);

  useEffect(() => {
    if (board.solved && !guided) nextButton.current?.focus();
  }, [board.solved, guided]);

  const focusCell = (cell: Position) => {
    setFocused(cell);
    cellElements.current.get(cellKey(cell))?.focus();
  };
  // Each step that points at a cell to mark moves the focus there.
  const guideFocus = guide?.focus ?? null;
  const guideFocusKey = guide && guideFocus ? `${guide.id} ${cellKey(guideFocus)}` : null;
  const focusGuided = useEffectEvent(() => {
    if (guideFocus) focusCell(guideFocus);
  });
  useEffect(() => {
    if (guideFocusKey) focusGuided();
  }, [guideFocusKey]);

  // A hint describes the board it was asked on, so it stays until the board changes. The
  // clock starts with the first mark, so time spent reading the board first is not counted.
  const act = (action: BoardAction) => {
    // The drag's crosses are worked out from the board it began on, which this changes.
    if (action.type !== "cross") drag.endDrag();
    setHint(null);
    setRefusal(null);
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
    setBoard(next);
  };

  function refuse(cell: Position, reason: Refusal) {
    setRefusal((last) => ({ cell, reason, key: (last?.key ?? 0) + 1 }));
  }

  const drag = useGridDrag({
    size: puzzle.size,
    board,
    guide,
    onCross: (from, cells) => act({ type: "cross", from, cells }),
    onCancel: setBoard,
    onSlidElsewhere: (cell) => refuse(cell, "elsewhere"),
  });

  const cellRefs = useRef(new Map<string, (element: HTMLButtonElement | null) => void>());
  const cellRef = useCallback((row: number, col: number) => {
    const key = cellKey([row, col]);
    let ref = cellRefs.current.get(key);
    if (!ref) {
      ref = (element) => {
        if (element) cellElements.current.set(key, element);
        else cellElements.current.delete(key);
      };
      cellRefs.current.set(key, ref);
    }
    return ref;
  }, []);

  const moveFocus = useStableCallback((row: number, col: number, event: KeyboardEvent) => {
    drag.forgetDrag();
    const target = focusTarget(event.key, [row, col], puzzle.size);
    if (!target) return;
    event.preventDefault();
    focusCell(target);
  });

  const tap = useStableCallback((row: number, col: number) => {
    if (drag.swallowsClick()) return;
    setFocused([row, col]);
    const refused = guide && guideRefusal(guide, board.grid, [row, col]);
    if (refused) {
      refuse([row, col], refused);
      return;
    }
    act({ type: "tap", row, col });
  });
  const startDrag = useStableCallback(drag.startDrag);
  const moveDrag = useStableCallback(drag.moveDrag);

  const shownHint = guide?.hint ?? hint;
  // Worked out again only when the board or what it shows changes, not on each clock tick.
  const cells = useMemo(() => {
    const guideView = guide
      ? { cells: guide.cells, marking: guide.goal !== null, spot: guide.spot, refused: refusal }
      : undefined;
    return boardCells(puzzle, board, shownHint, focused, t, guideView);
  }, [puzzle, board, shownHint, focused, t, guide, refusal]);
  // The same bundle across clock ticks, so the memoised grid skips them.
  const grid: GridView = useMemo(
    () => ({
      size: puzzle.size,
      cells,
      solved: board.solved,
      label: t("grid"),
      cellRef,
      tap,
      moveFocus,
      startDrag,
      moveDrag,
    }),
    [puzzle.size, cells, board.solved, t, cellRef, tap, moveFocus, startDrag, moveDrag],
  );
  const view = boardView(puzzle, board, shownHint, stopwatch.elapsed, t);
  return {
    ...view,
    grid,
    board,
    refusal,
    hintKey,
    nextButton,
    /** Sets the board outright, for a lesson moving between steps; ends any drag, whose
     * crosses were worked out for the step before. */
    restore: (to: Board) => act({ type: "restore", board: to }),
    undo: () => act({ type: "undo" }),
    restart: () => act({ type: "restart" }),
    showHint: () => {
      if (board.solved) return;
      setHint(getHint(board.grid, puzzle.solution, puzzle.regions));
      setHintKey((key) => key + 1);
    },
  };
}

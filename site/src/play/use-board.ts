import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { type Board, newBoard } from "@/game/board";
import { getHint, type Hint } from "@/game/hints";
import { at, type Position, type Puzzle } from "@/game/puzzle";
import {
  type BoardAction,
  type BoardGuide,
  type BoardText,
  boardAfter,
  boardCells,
  boardView,
  cellAt,
  cellKey,
  dragAllowed,
  extendPath,
  focusTarget,
  guidedPath,
  guideRefusal,
  isDragClick,
  type Refusal,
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
  const drag = useRef<Drag | null>(null);
  // Whether the drag under way has crossed anything out, and when the last one that did
  // ended: the browser still sends a click for it, which must not also tap a cell.
  const painting = useRef(false);
  const dragEnd = useRef<number | null>(null);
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
    return () => drag.current?.stopListening.abort();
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
    if (action.type !== "cross") endDrag();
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

  /** Ends a press let go on the grid. One that slid only over cells the step doesn't point at
   * marked nothing, and its click lands on no single cell, so it is refused here instead. */
  function releaseDrag() {
    const released = drag.current?.path;
    const slidElsewhere = guide && !painting.current && released && released.length > 1;
    endDrag();
    const last = released?.at(-1);
    if (slidElsewhere && last) refuse(last, "elsewhere");
  }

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
    if (painting.current) setBoard(current.from);
    endDrag();
  }

  const cellUnder = (event: PointerEvent<HTMLElement>) =>
    cellAt(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect(), puzzle.size);

  const cellRefs = useRef(new Map<string, (element: HTMLButtonElement | null) => void>());
  const cellRef = (row: number, col: number) => {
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
  };

  const moveFocus = (row: number, col: number, event: KeyboardEvent) => {
    dragEnd.current = null;
    const target = focusTarget(event.key, [row, col], puzzle.size);
    if (!target) return;
    event.preventDefault();
    focusCell(target);
  };

  const tap = (row: number, col: number) => {
    if (painting.current) return;
    if (isDragClick(dragEnd.current, performance.now())) {
      dragEnd.current = null;
      return;
    }
    setFocused([row, col]);
    const refused = guide && guideRefusal(guide, board.grid, [row, col]);
    if (refused) {
      refuse([row, col], refused);
      return;
    }
    act({ type: "tap", row, col });
  };

  /** A press on an empty or crossed cell starts a drag that crosses out the cells it passes. */
  const startDrag = (event: PointerEvent<HTMLElement>) => {
    // A second finger means a pinch, not a drag: the drag's crosses go.
    if (!event.isPrimary) {
      cancelDrag();
      return;
    }
    if (board.solved || event.button !== 0 || !dragAllowed(guide)) return;
    dragEnd.current = null;
    const cell = cellUnder(event);
    if (!cell || at(board.grid, ...cell) === "star") return;
    drag.current?.stopListening.abort();
    const pointer = event.pointerId;
    const stopListening = new AbortController();
    // On the window, as a press let go off the grid before the drag began is never the grid's.
    const ifOurs = (then: () => void) => (ended: globalThis.PointerEvent) => {
      if (ended.pointerId === pointer) then();
    };
    window.addEventListener("pointerup", ifOurs(releaseDrag), { signal: stopListening.signal });
    window.addEventListener("pointercancel", ifOurs(cancelDrag), {
      signal: stopListening.signal,
    });
    drag.current = { pointer, from: board, path: [cell], inGrid: true, stopListening };
  };

  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (current?.pointer !== event.pointerId) return;
    // Let go outside the browser window, where not even the window hears it: a hover must
    // not paint.
    if (event.buttons === 0) {
      endDrag();
      return;
    }
    const cell = cellUnder(event);
    const cameBack = !current.inGrid;
    current.inGrid = cell !== null;
    if (!cell) return;
    const path = extendPath(current.path, cell, !cameBack);
    if (path === current.path) return;
    current.path = path;
    const cells = guide ? guidedPath(guide, path) : path;
    if (cells.length === 0) return;
    if (!painting.current) {
      // Keeps the moves coming to the grid when the pointer leaves it, or a touch began on a cell.
      event.currentTarget.setPointerCapture(event.pointerId);
      painting.current = true;
    }
    act({ type: "cross", from: current.from, cells });
  };

  const shownHint = guide?.hint ?? hint;
  // Worked out again only when the board or what it shows changes, not on each clock tick.
  const cells = useMemo(() => {
    const guideView = guide
      ? { cells: guide.cells, marking: guide.goal !== null, spot: guide.spot, refused: refusal }
      : undefined;
    return boardCells(puzzle, board, shownHint, focused, t, guideView);
  }, [puzzle, board, shownHint, focused, t, guide, refusal]);
  const view = boardView(puzzle, board, shownHint, stopwatch.elapsed, t);
  return {
    ...view,
    grid: {
      size: puzzle.size,
      cells,
      solved: view.solved,
      label: t("grid"),
      cellRef,
      tap,
      moveFocus,
      startDrag,
      moveDrag,
    },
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

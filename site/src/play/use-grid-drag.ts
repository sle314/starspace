import { type PointerEvent, useEffect, useRef } from "react";
import type { Board } from "@/game/board";
import { at, type Position } from "@/game/puzzle";
import {
  type BoardGuide,
  cellAt,
  dragAllowed,
  extendPath,
  guidedPath,
  isDragClick,
} from "@/play/board.helpers";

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

interface GridDragOptions {
  size: number;
  board: Board;
  guide: BoardGuide | null;
  /** Crosses out `cells`, worked out from `from`, the board the drag began on. */
  onCross: (from: Board, cells: readonly Position[]) => void;
  /** Puts back `from`, for a drag that ends as if it never happened. */
  onCancel: (from: Board) => void;
  /** A guided press that slid only over cells the step doesn't point at, let go on `cell`. */
  onSlidElsewhere: (cell: Position) => void;
}

/** Pressing on an empty or crossed cell and sliding crosses out the cells passed, as one move. */
export function useGridDrag({
  size,
  board,
  guide,
  onCross,
  onCancel,
  onSlidElsewhere,
}: GridDragOptions) {
  const drag = useRef<Drag | null>(null);
  // Whether the drag under way has crossed anything out, and when the last one that did
  // ended: the browser still sends a click for it, which must not also tap a cell.
  const painting = useRef(false);
  const dragEnd = useRef<number | null>(null);

  useEffect(() => () => drag.current?.stopListening.abort(), []);

  function endDrag() {
    drag.current?.stopListening.abort();
    drag.current = null;
    if (painting.current) dragEnd.current = performance.now();
    painting.current = false;
  }

  /** Ends a press let go on the grid. One that slid only over cells the step doesn't point at
   * marked nothing, and its click lands on no single cell, so it is refused here instead. */
  function releaseDrag() {
    const released = drag.current?.path;
    const slidElsewhere = guide && !painting.current && released && released.length > 1;
    endDrag();
    const last = released?.at(-1);
    if (slidElsewhere && last) onSlidElsewhere(last);
  }

  function cancelDrag() {
    const current = drag.current;
    if (!current) return;
    if (painting.current) onCancel(current.from);
    endDrag();
  }

  const cellUnder = (event: PointerEvent<HTMLElement>) =>
    cellAt(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect(), size);

  return {
    endDrag,
    /** Whether a click is a drag's own rather than a tap; reading it uses up a drag's click. */
    swallowsClick: () => {
      if (painting.current) return true;
      if (!isDragClick(dragEnd.current, performance.now())) return false;
      dragEnd.current = null;
      return true;
    },
    /** Forgets the last drag, so the next click is a tap whenever it comes. */
    forgetDrag: () => {
      dragEnd.current = null;
    },
    startDrag: (event: PointerEvent<HTMLElement>) => {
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
      onCross(current.from, cells);
    },
  };
}

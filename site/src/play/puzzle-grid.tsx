import { type KeyboardEvent, memo, type PointerEvent } from "react";
import type { CellView } from "@/play/board.helpers";
import { CellButton, CellMark, GridFrame } from "@/play/puzzle-grid.style";

/** What the puzzle grid draws, and its handlers, for the play board and the lesson alike. */
export interface GridView {
  size: number;
  cells: CellView[];
  solved: boolean;
  label: string;
  /** The same ref callback for a cell on every render, so React never detaches it. */
  cellRef: (row: number, col: number) => (element: HTMLButtonElement | null) => void;
  tap: (row: number, col: number) => void;
  moveFocus: (row: number, col: number, event: KeyboardEvent) => void;
  startDrag: (event: PointerEvent<HTMLElement>) => void;
  moveDrag: (event: PointerEvent<HTMLElement>) => void;
}

/** The cells of a puzzle, for the play board and the lesson alike. */
export const PuzzleGrid = memo(function PuzzleGrid({ grid }: { grid: GridView }) {
  const { size, cells, solved, label, cellRef, tap, moveFocus, startDrag, moveDrag } = grid;
  return (
    <GridFrame
      size={size}
      solved={solved}
      label={label}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
    >
      {cells.map((cell) => (
        <CellButton
          key={cell.key}
          region={cell.region}
          edges={cell.edges}
          corner={cell.corner}
          hinted={cell.hinted}
          highlight={cell.highlightEdges}
          refused={cell.refused}
          solved={solved}
          label={cell.label}
          tabIndex={cell.tabIndex}
          ref={cellRef(cell.row, cell.col)}
          onClick={() => tap(cell.row, cell.col)}
          onKeyDown={(event) => moveFocus(cell.row, cell.col, event)}
        >
          <CellMark state={cell.state} conflict={cell.conflict} solved={solved} />
        </CellButton>
      ))}
    </GridFrame>
  );
});

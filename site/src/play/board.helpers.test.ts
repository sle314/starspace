import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { newBoard, tapCell } from "@/game/board";
import { SMALL_REGIONS, SMALL_STARS } from "@/game/fixtures";
import type { HintKind } from "@/game/hints";
import { getHint } from "@/game/hints";
import { solutionGrid } from "@/game/solver";
import { boardView, cellEdges, focusTarget } from "@/play/board.helpers";
import messages from "../../messages/en.json";

const t = createTranslator({ locale: "en", messages, namespace: "board" });
const puzzle = {
  size: 5,
  seed: 11,
  regions: SMALL_REGIONS,
  solution: solutionGrid(5, SMALL_STARS),
};

describe("cellEdges", () => {
  it("thickens sides that border another region or the grid's edge", () => {
    expect(cellEdges(SMALL_REGIONS, 0, 0)).toEqual({
      top: true,
      right: false,
      bottom: false,
      left: true,
    });
    expect(cellEdges(SMALL_REGIONS, 1, 2)).toEqual({
      top: true,
      right: false,
      bottom: false,
      left: false,
    });
  });
});

describe("focusTarget", () => {
  it("moves one cell with the arrow keys, stopping at the edges", () => {
    expect(focusTarget("ArrowUp", [2, 3], 5)).toEqual([1, 3]);
    expect(focusTarget("ArrowDown", [2, 3], 5)).toEqual([3, 3]);
    expect(focusTarget("ArrowLeft", [2, 3], 5)).toEqual([2, 2]);
    expect(focusTarget("ArrowRight", [2, 3], 5)).toEqual([2, 4]);
    expect(focusTarget("ArrowUp", [0, 0], 5)).toEqual([0, 0]);
    expect(focusTarget("ArrowRight", [4, 4], 5)).toEqual([4, 4]);
  });

  it("jumps to the ends of the row with Home and End, and ignores other keys", () => {
    expect(focusTarget("Home", [2, 3], 5)).toEqual([2, 0]);
    expect(focusTarget("End", [2, 3], 5)).toEqual([2, 4]);
    expect(focusTarget("Enter", [2, 3], 5)).toBeNull();
  });
});

describe("boardView", () => {
  it("labels every cell with its state", () => {
    let board = newBoard(5);
    board = tapCell(tapCell(board, SMALL_REGIONS, 0, 0), SMALL_REGIONS, 0, 0);
    const view = boardView(puzzle, board, null, [0, 1], t);
    expect(view.cells).toHaveLength(25);
    expect(view.cells[0]?.label).toBe("Row 1, column 1, region 1, star");
    expect(view.cells[1]?.label).toBe("Row 1, column 2, region 1, ruled out");
    expect(view.cells.filter((cell) => cell.tabIndex === 0)).toMatchObject([{ row: 0, col: 1 }]);
    expect(view.hintText).toBeNull();
  });

  it("calls out conflicting stars and words the hint", () => {
    let board = newBoard(5);
    for (const [row, col] of [
      [0, 0],
      [1, 1],
    ] as const) {
      board = tapCell(tapCell(board, SMALL_REGIONS, row, col), SMALL_REGIONS, row, col);
    }
    const hint = getHint(board.grid, puzzle.solution, SMALL_REGIONS);
    const view = boardView(puzzle, board, hint, [0, 0], t);
    expect(view.cells[6]?.label).toBe("Row 2, column 2, region 4, star breaking a rule");
    expect(view.hintText).toContain("row 2, column 2");
    expect(view.cells.find((cell) => cell.hinted)).toMatchObject({ row: 1, col: 1 });
  });

  it("has a message for every kind of hint", () => {
    const kinds: HintKind[] = [
      "misplacedTouching",
      "misplacedRow",
      "misplacedColumn",
      "misplacedRegion",
      "misplaced",
      "wouldEmptyRow",
      "wouldEmptyColumn",
      "wouldEmptyRegion",
      "onlyCellInRow",
      "onlyCellInColumn",
      "onlyCellInRegion",
      "regionInRow",
      "regionInColumn",
      "reveal",
    ];
    expect(Object.keys(messages.board.hints).sort()).toEqual([...kinds].sort());
  });
});

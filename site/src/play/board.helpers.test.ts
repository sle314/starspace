import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { newBoard, tapCell } from "@/game/board";
import { SMALL_REGIONS, SMALL_STARS } from "@/game/fixtures";
import type { HintKind } from "@/game/hints";
import { getHint } from "@/game/hints";
import { solutionGrid } from "@/game/solver";
import {
  type BoardGuide,
  boardAfter,
  boardView,
  cellAt,
  cellEdges,
  DRAG_CLICK_MS,
  dragAllowed,
  edgesOf,
  extendPath,
  focusTarget,
  gridCorner,
  guideDone,
  guidedPath,
  guideRefusal,
  hintMessageValues,
  isDragClick,
  namedRegions,
} from "@/play/board.helpers";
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

describe("gridCorner", () => {
  it("names the four corner cells and no other", () => {
    expect(gridCorner(0, 0, 5)).toBe("top-left");
    expect(gridCorner(0, 4, 5)).toBe("top-right");
    expect(gridCorner(4, 0, 5)).toBe("bottom-left");
    expect(gridCorner(4, 4, 5)).toBe("bottom-right");
    expect(gridCorner(0, 2, 5)).toBeNull();
    expect(gridCorner(2, 0, 5)).toBeNull();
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

describe("boardAfter", () => {
  it("applies each kind of action", () => {
    const start = newBoard(5);
    const tapped = boardAfter(start, SMALL_REGIONS, { type: "tap", row: 0, col: 0 });
    expect(tapped.grid[0]?.[0]).toBe("cross");
    const dragged = boardAfter(tapped, SMALL_REGIONS, {
      type: "cross",
      from: start,
      cells: [
        [1, 0],
        [1, 1],
      ],
    });
    expect(dragged.grid[0]?.[0]).toBe("empty");
    expect(dragged.grid[1]?.slice(0, 2)).toEqual(["cross", "cross"]);
    expect(boardAfter(tapped, SMALL_REGIONS, { type: "undo" }).grid[0]?.[0]).toBe("empty");
    expect(boardAfter(tapped, SMALL_REGIONS, { type: "restart" }).moves).toBe(2);
  });
});

describe("cellAt", () => {
  const box = { left: 100, top: 50, width: 500, height: 500 };

  it("finds the cell under a point", () => {
    expect(cellAt(101, 51, box, 5)).toEqual([0, 0]);
    expect(cellAt(350, 160, box, 5)).toEqual([1, 2]);
    expect(cellAt(599, 549, box, 5)).toEqual([4, 4]);
  });

  it("finds none outside the grid", () => {
    expect(cellAt(99, 60, box, 5)).toBeNull();
    expect(cellAt(200, 550, box, 5)).toBeNull();
    expect(cellAt(600, 60, box, 5)).toBeNull();
  });
});

describe("extendPath", () => {
  it("starts with the first cell and adds each new one", () => {
    const start = extendPath([], [1, 1], true);
    expect(start).toEqual([[1, 1]]);
    expect(extendPath(start, [1, 2], true)).toEqual([
      [1, 1],
      [1, 2],
    ]);
  });

  it("keeps the same path while the pointer stays on its last cell", () => {
    const path = [[1, 1]] as const;
    expect(extendPath(path, [1, 1], true)).toBe(path);
  });

  it("fills in cells a quick pointer skipped", () => {
    expect(extendPath([[0, 0]], [0, 3], true)).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ]);
    expect(extendPath([[0, 0]], [2, 2], true)).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
    ]);
  });
});

describe("extendPath without filling the gap", () => {
  it("adds only the cell the pointer came back in at", () => {
    expect(extendPath([[1, 0]], [4, 0], false)).toEqual([
      [1, 0],
      [4, 0],
    ]);
    const path = [[4, 0]] as const;
    expect(extendPath(path, [4, 0], false)).toBe(path);
  });
});

describe("isDragClick", () => {
  it("takes a click soon after a drag ended for the drag's own", () => {
    expect(isDragClick(1000, 1000)).toBe(true);
    expect(isDragClick(1000, 1000 + DRAG_CLICK_MS - 1)).toBe(true);
  });

  it("takes a later click, or one with no drag before it, for a tap", () => {
    expect(isDragClick(1000, 1000 + DRAG_CLICK_MS)).toBe(false);
    expect(isDragClick(null, 1000)).toBe(false);
  });
});

describe("boardView", () => {
  it("labels every cell with its state", () => {
    let board = newBoard(5);
    board = tapCell(tapCell(board, SMALL_REGIONS, 0, 0), SMALL_REGIONS, 0, 0);
    const view = boardView(puzzle, board, null, [0, 1], 0, t);
    expect(view.cells).toHaveLength(25);
    expect(view.cells[0]?.label).toBe("Row 1, column 1, region 5, star");
    expect(view.cells[1]?.label).toBe("Row 1, column 2, region 5, ruled out");
    expect(view.cells.filter((cell) => cell.tabIndex === 0)).toMatchObject([{ row: 0, col: 1 }]);
    expect(view.hintText).toBeNull();
  });

  it("calls out conflicting stars and words the hint", () => {
    let board = tapCell(tapCell(newBoard(5), SMALL_REGIONS, 0, 0), SMALL_REGIONS, 0, 0);
    // Ruled out by the first star, so one tap puts the second there.
    board = tapCell(board, SMALL_REGIONS, 1, 1);
    const hint = getHint(board.grid, puzzle.solution, SMALL_REGIONS);
    const view = boardView(puzzle, board, hint, [0, 0], 0, t);
    expect(view.hintText).toContain("row 2, column 2");
    expect(view.cells.find((cell) => cell.hinted)).toMatchObject({
      row: 1,
      col: 1,
      label: "Row 2, column 2, region 4, star breaking a rule, hinted",
    });
    expect(view.cells.some((cell) => cell.highlighted)).toBe(false);
  });

  it("highlights every cell of the region a hint names", () => {
    const hint = {
      row: 0,
      col: 1,
      action: "cross",
      kind: "wouldEmptyRegion",
      values: { row: 1, col: 2, blockedRegion: 3 },
    } as const;
    const view = boardView(puzzle, newBoard(5), hint, [0, 0], 0, t);
    const named = view.cells.filter((cell) => cell.highlighted);
    expect(named.map((cell) => cell.key)).toEqual(
      view.cells.filter((cell) => cell.region === 2).map((cell) => cell.key),
    );
    expect(view.hintText).toContain("the highlighted region (region 3)");
  });

  it("highlights both regions a squeeze names", () => {
    const hint = {
      row: 0,
      col: 2,
      action: "cross",
      kind: "regionsInRows",
      values: { row: 1, col: 3, region: 2, otherRegion: 4, lineA: 4, lineB: 5 },
    } as const;
    const view = boardView(puzzle, newBoard(5), hint, [0, 0], 0, t);
    const named = new Set(view.cells.filter((cell) => cell.highlighted).map((c) => c.region));
    expect(named).toEqual(new Set([1, 3]));
    expect(view.hintText).toBe(
      "The highlighted regions (regions 2 and 4) can only have their stars in rows 4 and 5, so no other cell in those rows can hold a star. Cross out row 1, column 3.",
    );
  });

  it("names several lines as a list, and highlights every region a squeeze names", () => {
    const hint = {
      row: 2,
      col: 1,
      action: "cross",
      kind: "squeezeRowsInRegions",
      values: { row: 3, col: 2, units: [1, 2, 4], lines: [1, 3, 5], regions: [1, 3, 5] },
    } as const;
    const view = boardView(puzzle, newBoard(5), hint, [0, 0], 0, t);
    const named = new Set(view.cells.filter((cell) => cell.highlighted).map((c) => c.region));
    expect(named).toEqual(new Set([0, 2, 4]));
    expect(view.hintText).toBe(
      "Rows 1, 2, and 4 can only have their stars in the highlighted regions (regions 1, 3, and 5), so no other cell in those regions can hold a star. Cross out row 3, column 2.",
    );
  });

  it("titles the board with its size, and its level when it was made for one", () => {
    expect(boardView(puzzle, newBoard(5), null, [0, 0], 0, t).title).toBe("5 × 5");
    const hard = { ...puzzle, level: "hard" } as const;
    expect(boardView(hard, newBoard(5), null, [0, 0], 0, t).title).toBe("5 × 5 · Hard");
  });

  it("titles a board with the grade its puzzle settled for, not the level asked for", () => {
    const settled = { ...puzzle, level: "hard", grade: "medium" } as const;
    expect(boardView(settled, newBoard(5), null, [0, 0], 0, t).title).toBe("5 × 5 · Medium");
    const beyond = { ...puzzle, level: "hard", grade: "beyond" } as const;
    expect(boardView(beyond, newBoard(5), null, [0, 0], 0, t).title).toBe("5 × 5");
  });

  it("words the time and moves a solved board took", () => {
    let board = newBoard(5);
    for (const [row, col] of SMALL_STARS) {
      board = tapCell(tapCell(board, SMALL_REGIONS, row, col), SMALL_REGIONS, row, col);
    }
    const view = boardView(puzzle, board, null, [0, 0], 272_400, t);
    expect(view.time).toBe("4:32");
    expect(view.solvedStats).toBe("4:32 · 10 moves");
    expect(view.solvedAnnouncement).toBe("Solved in 4:32, with 10 moves");
    expect(boardView(puzzle, newBoard(5), null, [0, 0], 0, t).solvedAnnouncement).toBe("");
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
      "xWingRows",
      "xWingColumns",
      "regionsInRows",
      "regionsInColumns",
      "squeezeRowsInColumns",
      "squeezeColumnsInRows",
      "squeezeRegionsInRows",
      "squeezeRegionsInColumns",
      "squeezeRowsInRegions",
      "squeezeColumnsInRegions",
      "reveal",
    ];
    expect(Object.keys(messages.board.hints).sort()).toEqual([...kinds].sort());
  });
});

describe("hintMessageValues", () => {
  it("words a list of numbers and leaves single numbers as they are", () => {
    expect(hintMessageValues({ row: 2, units: [1, 4], lines: [2, 3, 6] })).toEqual({
      row: 2,
      units: "1 and 4",
      lines: "2, 3, and 6",
    });
  });
});

describe("namedRegions", () => {
  it("collects every region a hint names, alone or in a list", () => {
    expect(namedRegions({ row: 1, col: 1, blockedRegion: 3 })).toEqual([3]);
    expect(namedRegions({ region: 2, otherRegion: 4, lineA: 1, lineB: 2 })).toEqual([2, 4]);
    expect(namedRegions({ units: [1, 2], lines: [5, 6], regions: [5, 6] })).toEqual([5, 6]);
    expect(namedRegions({ row: 1, col: 1 })).toEqual([]);
  });
});

describe("a guided board", () => {
  const crossStep: BoardGuide = {
    id: "drag",
    cells: [
      [1, 2],
      [1, 3],
    ],
    goal: "cross",
    hint: null,
    spot: null,
    focus: [1, 2],
  };
  const starStep: BoardGuide = { ...crossStep, id: "star", cells: [[0, 0]], goal: "star" };
  const readStep: BoardGuide = { ...crossStep, id: "row", goal: null };
  const empty = newBoard(5);

  it("lets only the step's cells react, and only toward its goal", () => {
    expect(guideRefusal(crossStep, empty.grid, [1, 2])).toBeNull();
    expect(guideRefusal(crossStep, empty.grid, [0, 0])).toBe("elsewhere");
    expect(guideRefusal(readStep, empty.grid, [1, 2])).toBe("read");
    const crossed = tapCell(empty, SMALL_REGIONS, 1, 2);
    // A second tap would make a star, which a crossing step doesn't ask for.
    expect(guideRefusal(crossStep, crossed.grid, [1, 2])).toBe("wrongMark");
  });

  it("counts the cross on the way to a star as progress, and judges the state a tap leaves", () => {
    expect(guideRefusal(starStep, empty.grid, [0, 0])).toBeNull();
    const crossed = tapCell(empty, SMALL_REGIONS, 0, 0);
    expect(guideRefusal(starStep, crossed.grid, [0, 0])).toBeNull();
    const starred = tapCell(crossed, SMALL_REGIONS, 0, 0);
    expect(guideRefusal(starStep, starred.grid, [0, 0])).toBe("wrongMark");
  });

  it("crosses out only the step's cells along a drag", () => {
    const path = [
      [1, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ] as const;
    expect(guidedPath(crossStep, path)).toEqual([
      [1, 2],
      [1, 3],
    ]);
    expect(guidedPath(starStep, path)).toEqual([]);
  });

  it("lets a press start a drag only on the play board or a step that asks for crosses", () => {
    expect(dragAllowed(null)).toBe(true);
    expect(dragAllowed(crossStep)).toBe(true);
    expect(dragAllowed(starStep)).toBe(false);
    expect(dragAllowed(readStep)).toBe(false);
  });

  it("finishes a step however its cells got their marks, single taps for a drag included", () => {
    expect(guideDone(crossStep, empty.grid)).toBe(false);
    const oneTapped = tapCell(empty, SMALL_REGIONS, 1, 2);
    expect(guideDone(crossStep, oneTapped.grid)).toBe(false);
    expect(guideDone(crossStep, tapCell(oneTapped, SMALL_REGIONS, 1, 3).grid)).toBe(true);
    const starred = tapCell(tapCell(empty, SMALL_REGIONS, 0, 0), SMALL_REGIONS, 0, 0);
    expect(guideDone(starStep, starred.grid)).toBe(true);
    expect(guideDone(readStep, starred.grid)).toBe(false);
    // A cell a star rules out counts as crossed.
    const ruledOut = { ...crossStep, cells: [[0, 1]] as const };
    expect(guideDone(ruledOut, starred.grid)).toBe(true);
  });

  it("sets a board outright to restore one", () => {
    const crossed = tapCell(empty, SMALL_REGIONS, 1, 2);
    expect(boardAfter(crossed, SMALL_REGIONS, { type: "restore", board: empty })).toBe(empty);
  });

  it("names and rings the cells a step points at, and marks a refused one", () => {
    const view = boardView(puzzle, empty, null, [0, 0], 0, t, {
      cells: crossStep.cells,
      marking: true,
      spot: null,
      refused: { cell: [4, 4], key: 3 },
    });
    const at = (row: number, col: number) =>
      view.cells.find((cell) => cell.row === row && cell.col === col);
    expect(at(1, 2)).toMatchObject({ highlighted: true, hinted: true, refused: null });
    expect(at(1, 2)?.label).toBe("Row 2, column 3, region 4, empty, highlighted");
    expect(at(0, 0)).toMatchObject({ highlighted: false, refused: null });
    expect(at(4, 4)?.refused).toBe(3);
  });

  it("outlines a highlighted group only where it meets the rest of the grid", () => {
    const row = (r: number, c: number) => r === 1 && c >= 0 && c < 3;
    expect(edgesOf(row, 1, 0)).toEqual({ top: true, right: false, bottom: true, left: true });
    expect(edgesOf(row, 1, 1)).toEqual({ top: true, right: false, bottom: true, left: false });
    expect(edgesOf(row, 1, 2)).toEqual({ top: true, right: true, bottom: true, left: false });
  });

  it("rings a read step's spot like a hint, apart from the cells it points at", () => {
    const view = boardView(puzzle, empty, null, [0, 0], 0, t, {
      cells: crossStep.cells,
      marking: false,
      spot: [2, 2],
      refused: null,
    });
    const at = (row: number, col: number) =>
      view.cells.find((cell) => cell.row === row && cell.col === col);
    expect(at(2, 2)).toMatchObject({ hinted: true, highlighted: false });
    expect(at(2, 2)?.label).toMatch(/, hinted$/);
    expect(at(1, 2)).toMatchObject({ hinted: false, highlighted: true });
  });
});

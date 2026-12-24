import { describe, expect, it } from "vitest";
import { type Board, crossCells, newBoard, tapCell } from "@/game/board";
import { getHint, type Hint } from "@/game/hints";
import { gradePuzzle } from "@/game/logic";
import { at, type Position } from "@/game/puzzle";
import { solve } from "@/game/solver";
import { LESSON_PUZZLE } from "@/learn/lesson-puzzle";
import { LESSON_STEPS, type LessonStep } from "@/learn/lesson-steps";
import messages from "../../messages/en.json";

const { regions, solution } = LESSON_PUZZLE;

const stepsOf = <Kind extends LessonStep["kind"]>(kind: Kind) =>
  LESSON_STEPS.filter((step): step is Extract<LessonStep, { kind: Kind }> => step.kind === kind);

function star(board: Board, [row, col]: Position): Board {
  let next = tapCell(board, regions, row, col);
  if (at(next.grid, row, col) !== "star") next = tapCell(next, regions, row, col);
  return next;
}

function followHint(board: Board, hint: Hint): Board {
  const cell: Position = [hint.row, hint.col];
  return hint.action === "star" ? star(board, cell) : tapCell(board, regions, ...cell);
}

/** The board the controls part leaves: its crosses, then its star. */
function afterControls(): Board {
  let board = newBoard(LESSON_PUZZLE.size);
  for (const step of stepsOf("mark")) {
    board =
      step.mark === "cross"
        ? crossCells(board, regions, step.highlight)
        : step.highlight.reduce(star, board);
  }
  return board;
}

/** Whether a star in `cell` would leave some row, column or region without a star or a
 * cell that could still take one. */
function starWouldEmptyALine(board: Board, cell: Position): boolean {
  const { grid } = star(board, cell);
  const span = [...regions.keys()];
  const lines: Position[][] = [
    ...span.map((row) => span.map((col): Position => [row, col])),
    ...span.map((col) => span.map((row): Position => [row, col])),
    ...[...new Set(regions.flat())].map((region) =>
      span.flatMap((row) =>
        span.flatMap((col): Position[] => (at(regions, row, col) === region ? [[row, col]] : [])),
      ),
    ),
  ];
  return lines.some((line) =>
    line.every(([row, col]) => !["star", "empty"].includes(at(grid, row, col))),
  );
}

/** Whether a would-empty-region hint's region has its open cells in the crossed cell's row or
 * column, so it also shows a region confined to one line. */
function regionInCellsLine(board: Board, hint: Hint): boolean {
  if (hint.kind !== "wouldEmptyRegion") return false;
  const region = (hint.values.blockedRegion as number) - 1;
  const open = regions.flatMap((line, row) =>
    line.flatMap((value, col): Position[] =>
      value === region && at(board.grid, row, col) === "empty" ? [[row, col]] : [],
    ),
  );
  return (
    open.length > 1 &&
    (open.every(([row]) => row === hint.row) || open.every(([, col]) => col === hint.col))
  );
}

describe("the lesson puzzle", () => {
  it("has one solution, and is Easy", () => {
    const stars = solution.flatMap((line, row) =>
      line.flatMap((isStar, col): Position[] => (isStar ? [[row, col]] : [])),
    );
    expect(solve(regions).solutions).toEqual([stars]);
    expect(gradePuzzle(regions)).toBe("easy");
  });
});

describe("the lesson steps", () => {
  it("go through the rules, the controls, the techniques, then the finish, in that order", () => {
    const parts = LESSON_STEPS.map((step) => step.part);
    expect(parts).toEqual([...parts].sort((a, b) => order(a) - order(b)));
    expect(new Set(LESSON_STEPS.map((step) => step.id)).size).toBe(LESSON_STEPS.length);
    expect(LESSON_STEPS.at(-1)?.kind).toBe("play");
  });

  it("rule out, on the touching step, the eight cells around the cell it points at", () => {
    const touch = stepsOf("read").find((step) => step.id === "touch");
    const [row, col] = touch?.spot ?? [-1, -1];
    expect(touch?.highlight).toHaveLength(8);
    for (const [r, c] of touch?.highlight ?? []) {
      expect(Math.max(Math.abs(r - row), Math.abs(c - col))).toBe(1);
    }
    expect(stepsOf("read").filter((step) => step.spot)).toEqual([touch]);
  });

  it("cross out in the controls part only cells the first hints cross out, in their order", () => {
    const crosses = stepsOf("mark").filter((step) => step.mark === "cross");
    expect(crosses.map((step) => step.id)).toEqual(["cross", "drag"]);
    let board = newBoard(LESSON_PUZZLE.size);
    for (const cell of crosses.flatMap((step) => step.highlight)) {
      const hint = getHint(board.grid, solution, regions);
      expect(hint).toMatchObject({ row: cell[0], col: cell[1], action: "cross" });
      board = tapCell(board, regions, ...cell);
    }
  });

  it("drag across cells in one straight line", () => {
    const drag = stepsOf("mark").find((step) => step.id === "drag");
    const cells = drag?.highlight ?? [];
    expect(cells.length).toBeGreaterThan(1);
    const rows = new Set(cells.map(([row]) => row));
    const cols = new Set(cells.map(([, col]) => col));
    expect(rows.size === 1 || cols.size === 1).toBe(true);
  });

  it("put the controls part's star on a star of the solution, last", () => {
    const marks = stepsOf("mark");
    const last = marks.at(-1);
    expect(last?.mark).toBe("star");
    expect(marks.filter((step) => step.mark === "star")).toHaveLength(1);
    for (const [row, col] of last?.highlight ?? []) expect(at(solution, row, col)).toBe(true);
  });

  it("give each technique as the hint engine does on the board the controls part leaves", () => {
    let board = afterControls();
    const taught = new Set<string>();
    const ideaOf = (kind: string) => (kind.startsWith("wouldEmpty") ? "wouldEmpty" : kind);
    for (const step of LESSON_STEPS.filter((each) => each.part === "techniques")) {
      if (step.kind === "hint") {
        expect(getHint(board.grid, solution, regions)).toEqual(step.hint);
        expect(step.highlight).toEqual([[step.hint.row, step.hint.col]]);
        taught.add(ideaOf(step.hint.kind));
        board = followHint(board, step.hint);
      } else {
        expect(step.kind).toBe("watch");
        // Only reasoning the lesson has already shown is done for the player, and the text
        // claims every cell at once, so each must follow from the board the step begins with.
        expect(taught).toContain("wouldEmpty");
        for (const cell of step.highlight) {
          expect(at(board.grid, ...cell)).toBe("empty");
          expect(starWouldEmptyALine(board, cell)).toBe(true);
        }
        board = crossCells(board, regions, step.highlight);
      }
    }
    expect(board.solved).toBe(false);
  });

  it("say each idea the first time it comes up, the region in one line where it shows", () => {
    let board = afterControls();
    const ideas: (string | null)[] = [];
    for (const step of LESSON_STEPS.filter((each) => each.part === "techniques")) {
      if (step.kind === "hint") {
        ideas.push(step.idea);
        if (step.idea === "regionInLine") expect(regionInCellsLine(board, step.hint)).toBe(true);
        if (step.idea === "wouldEmpty") expect(step.hint.kind).toMatch(/^wouldEmpty/);
        if (step.idea === "lastCell") expect(step.hint.kind).toMatch(/^onlyCell/);
        board = followHint(board, step.hint);
      } else {
        board = crossCells(board, regions, step.highlight);
      }
    }
    expect(ideas).toEqual(["wouldEmpty", "regionInLine", null, "lastCell"]);
  });

  it("leave a finish that the hints complete without revealing a star", () => {
    let board = afterControls();
    for (const step of LESSON_STEPS.filter((each) => each.part === "techniques")) {
      board =
        step.kind === "hint"
          ? followHint(board, step.hint)
          : crossCells(board, regions, step.highlight);
    }
    for (let move = 0; move < 100 && !board.solved; move++) {
      const hint = getHint(board.grid, solution, regions);
      if (!hint) break;
      expect(hint.kind).not.toBe("reveal");
      board = followHint(board, hint);
    }
    expect(board.solved).toBe(true);
  });

  it("have a message for every sentence and idea they use", () => {
    for (const step of LESSON_STEPS) {
      if (step.kind === "hint") {
        expect(Object.keys(messages.board.hints)).toContain(step.hint.kind);
        if (step.idea) expect(Object.keys(messages.learn.ideas)).toContain(step.idea);
      } else {
        expect(Object.keys(messages.learn.steps)).toContain(step.message);
      }
    }
  });
});

function order(part: LessonStep["part"]): number {
  return ["rules", "controls", "techniques", "finish"].indexOf(part);
}

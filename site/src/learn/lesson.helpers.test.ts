import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { newBoard, tapCell } from "@/game/board";
import { guideFor, refusalView, starsLeft, stepTextView } from "@/learn/lesson.helpers";
import { LESSON_PUZZLE } from "@/learn/lesson-puzzle";
import { LESSON_STEPS, type LessonStep } from "@/learn/lesson-steps";
import messages from "../../messages/en.json";

const t = createTranslator({ locale: "en", messages, namespace: "learn" });
const tHints = createTranslator({ locale: "en", messages, namespace: "board" });

function step(id: string): LessonStep {
  const found = LESSON_STEPS.find((each) => each.id === id);
  if (!found) throw new Error("no_such_step");
  return found;
}

describe("guideFor", () => {
  it("lets no cell react on a step that is only read or watched", () => {
    expect(guideFor(step("row"))).toMatchObject({ goal: null, focus: null, spot: null });
    expect(guideFor(step("touch"))).toMatchObject({ goal: null, spot: [3, 4] });
    expect(guideFor(step("same-1"))).toMatchObject({ goal: null, cells: [[1, 1]] });
  });

  it("asks for the step's mark on its cells, and focuses the first", () => {
    expect(guideFor(step("drag"))).toMatchObject({ goal: "cross", focus: [1, 2] });
    expect(guideFor(step("star"))).toMatchObject({ goal: "star", focus: [3, 4] });
  });

  it("shows a technique step's hint, and asks for what it says", () => {
    const guide = guideFor(step("last-cell"));
    expect(guide).toMatchObject({ goal: "star", cells: [[0, 2]], focus: [0, 2] });
    expect(guide?.hint?.kind).toBe("onlyCellInRow");
  });

  it("leaves the finish to the player", () => {
    expect(guideFor(step("finish"))).toBeNull();
  });
});

describe("stepTextView", () => {
  const count = LESSON_STEPS.length;
  const view = (id: string, index: number, stars = 4) =>
    stepTextView(step(id), index, count, stars, t, tHints);

  it("words a step with its place in the lesson", () => {
    expect(view("row", 0)).toEqual({
      progress: `Step 1 of ${count}`,
      text: messages.learn.steps.row,
      idea: null,
    });
  });

  it("gives a technique step the hint's own words and the idea behind it", () => {
    const { text, idea } = view("region-in-line", 9);
    expect(text).toBe(
      "A star in row 1, column 6 would leave the highlighted region (region 3) with nowhere for its star. Cross it out.",
    );
    expect(idea).toBe(messages.learn.ideas.regionInLine);
  });

  it("counts the cells a watch step crosses out, and the stars left to finish", () => {
    expect(view("same-1", 8).text).toContain("rules out the highlighted cell too");
    expect(view("same-2", 10).text).toContain("rules out the 8 highlighted cells too");
    expect(view("finish", count - 1, 4).text).toContain("4 stars to go");
    expect(view("finish", count - 1, 1).text).toContain("1 star to go");
  });
});

describe("starsLeft", () => {
  it("counts a star for every row the board has none in yet", () => {
    const board = newBoard(LESSON_PUZZLE.size);
    expect(starsLeft(board.grid)).toBe(6);
    const starred = tapCell(
      tapCell(board, LESSON_PUZZLE.regions, 0, 2),
      LESSON_PUZZLE.regions,
      0,
      2,
    );
    expect(starsLeft(starred.grid)).toBe(5);
  });
});

describe("refusalView", () => {
  it("says why a tap was refused, by what the step asks for", () => {
    expect(refusalView(null, step("row"), t)).toBeNull();
    const refused = (id: string, reason: "read" | "elsewhere" | "wrongMark") =>
      refusalView(reason, step(id), t);
    expect(refused("row", "read")).toBe(messages.learn.refused.read);
    expect(refused("drag", "elsewhere")).toBe(
      "This step is about the 3 cells with the bright ring. Tap one of those.",
    );
    // A hint step's region is highlighted too, so the refusal names the hint's own ring.
    expect(refused("region-in-line", "elsewhere")).toBe(
      "This step is about the cell with the bright ring. Tap that one.",
    );
    expect(refused("drag", "wrongMark")).toBe(messages.learn.refused.crossOnly);
    expect(refused("star", "wrongMark")).toBe(messages.learn.refused.starDone);
    expect(refused("last-cell", "wrongMark")).toBe(messages.learn.refused.starDone);
  });
});

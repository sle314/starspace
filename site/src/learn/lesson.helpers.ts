import type { HintKind } from "@/game/hints";
import type { CellState } from "@/game/rules";
import type { Translate } from "@/i18n";
import {
  LESSON_STEPS,
  type LessonIdea,
  type LessonMessage,
  type LessonStep,
} from "@/learn/lesson-steps";
import { type BoardGuide, hintMessageValues, type Refusal } from "@/play/board.helpers";

type RefusalKey = "read" | "elsewhere" | "crossOnly" | "starDone";
export type LessonText = Translate<
  "progress" | `steps.${LessonMessage}` | `ideas.${LessonIdea}` | `refused.${RefusalKey}`
>;
export type LessonHintText = Translate<`hints.${HintKind}`>;

/** What the board lets the player do on a step; null on the finish, where anything goes. */
export function guideFor(step: LessonStep): BoardGuide | null {
  const { id, highlight } = step;
  if (step.kind === "play") return null;
  if (step.kind === "mark") {
    const focus = highlight[0] ?? null;
    return { id, cells: highlight, goal: step.mark, hint: null, spot: null, focus };
  }
  if (step.kind === "hint") {
    const cell = [step.hint.row, step.hint.col] as const;
    return { id, cells: [cell], goal: step.hint.action, hint: step.hint, spot: null, focus: cell };
  }
  const spot = step.kind === "read" ? step.spot : null;
  return { id, cells: highlight, goal: null, hint: null, spot, focus: null };
}

/** Whether the player moves the step on with Next (true) or by marking cells (false). */
export function readsOn(step: LessonStep): boolean {
  return step.kind === "read" || step.kind === "watch";
}

function refusalKey(reason: Refusal, step: LessonStep): RefusalKey {
  if (reason !== "wrongMark") return reason;
  const goal = step.kind === "hint" ? step.hint.action : step.kind === "mark" ? step.mark : null;
  return goal === "star" ? "starDone" : "crossOnly";
}

/** The stars a board still needs, one per row. */
export function starsLeft(grid: CellState[][]): number {
  return Math.max(0, grid.length - grid.flat().filter((state) => state === "star").length);
}

/** The step's place in the lesson, its text, and its idea sentence if it has one. */
export function stepTextView(
  step: LessonStep,
  index: number,
  count: number,
  stars: number,
  t: LessonText,
  tHints: LessonHintText,
) {
  const text =
    step.kind === "hint"
      ? tHints(`hints.${step.hint.kind}`, hintMessageValues(step.hint.values))
      : t(`steps.${step.message}`, {
          count: step.kind === "play" ? stars : step.highlight.length,
        });
  return {
    progress: t("progress", { step: index + 1, count }),
    text,
    idea: step.kind === "hint" && step.idea ? t(`ideas.${step.idea}`) : null,
  };
}

/** Why the step refused a tap, or null when none was. */
export function refusalView(refusal: Refusal | null, step: LessonStep, t: LessonText) {
  return refusal
    ? t(`refused.${refusalKey(refusal, step)}`, { count: guideFor(step)?.cells.length ?? 0 })
    : null;
}

/** The lesson's step at `index`, which the lesson keeps in range. */
export function stepAt(index: number): LessonStep {
  const step = LESSON_STEPS[index];
  if (!step) throw new Error("lesson_step_missing");
  return step;
}

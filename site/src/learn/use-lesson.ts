import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { type Board, crossCells, newBoard } from "@/game/board";
import {
  guideFor,
  type LessonText,
  readsOn,
  refusalView,
  starsLeft,
  stepAt,
  stepTextView,
} from "@/learn/lesson.helpers";
import { LESSON_PUZZLE } from "@/learn/lesson-puzzle";
import { LESSON_STEPS } from "@/learn/lesson-steps";
import { type BoardText, guideDone } from "@/play/board.helpers";
import { useBoard } from "@/play/use-board";

/** The lesson: which step it is on, the board it guides, and the moves between steps. */
export function useLesson(t: LessonText, tBoard: BoardText) {
  const [index, setIndex] = useState(0);
  // Going back leaves the focus on Back, so pressing it again steps back further.
  const [cameBack, setCameBack] = useState(false);
  const step = stepAt(index);
  // Kept from render to render, so the board doesn't work its cells out again on each one.
  const guide = useMemo(() => {
    const stepGuide = guideFor(stepAt(index));
    return stepGuide && cameBack ? { ...stepGuide, focus: null } : stepGuide;
  }, [index, cameBack]);
  const playing = useBoard(LESSON_PUZZLE, tBoard, guide);
  // The board each step began with, so Back can put it back.
  const starts = useRef<Board[]>([newBoard(LESSON_PUZZLE.size)]);
  const nextButton = useRef<HTMLButtonElement>(null);
  const playLink = useRef<HTMLAnchorElement>(null);
  const moved = useRef(false);

  const goTo = (target: number, back: boolean) => {
    moved.current = true;
    setCameBack(back);
    setIndex(target);
  };
  const startOf = (target: number) => starts.current[target] ?? newBoard(LESSON_PUZZLE.size);

  const enter = (target: number, board: Board) => {
    // Undo and Start over on the finish never reach back into the lesson's own steps.
    const start = stepAt(target).kind === "play" ? { ...board, history: [] } : board;
    // Also when the board stays as it is: a drag that finished the step must end with it.
    playing.restore(start);
    starts.current[target] = start;
    goTo(target, false);
  };

  // A step the player does moves on by itself once its cells show their marks.
  const doneStep = guide && guideDone(guide, playing.board.grid) ? step.id : null;
  const advance = useEffectEvent(() => enter(index + 1, playing.board));
  useEffect(() => {
    if (doneStep) advance();
  }, [doneStep]);

  // A step that is read hands the focus to Next; one the player does, to its cell.
  const focusNext = useEffectEvent((shown: number) => {
    if (moved.current && !cameBack && readsOn(stepAt(shown))) nextButton.current?.focus();
  });
  useEffect(() => {
    focusNext(index);
  }, [index]);

  // The solved board's cells no longer react, so the focus moves on to what comes next.
  const done = step.kind === "play" && playing.solved;
  useEffect(() => {
    if (done) playLink.current?.focus();
  }, [done]);

  // A screen reader can drop a live region's change made as the focus moves, so the step's
  // text follows a moment after the effects above have moved the focus.
  const [shownIndex, setShownIndex] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setShownIndex(index));
    return () => clearTimeout(timer);
  }, [index]);

  return {
    ...stepTextView(
      stepAt(shownIndex),
      shownIndex,
      LESSON_STEPS.length,
      starsLeft(playing.board.grid),
      t,
      tBoard,
    ),
    refusalText: refusalView(playing.refusal?.reason ?? null, step, t),
    readsOn: readsOn(step),
    first: index === 0,
    finish: step.kind === "play",
    refusalKey: playing.refusal?.key ?? 0,
    // A technique step's hint is already its text; Hint itself only comes with the finish.
    hintText: step.kind === "play" ? playing.hintText : null,
    hintKey: playing.hintKey,
    done,
    playing,
    nextButton,
    playLink,
    next: () => {
      const after =
        step.kind === "watch"
          ? crossCells(playing.board, LESSON_PUZZLE.regions, step.highlight)
          : playing.board;
      enter(index + 1, after);
    },
    back: () => {
      const target = Math.max(0, index - 1);
      playing.restore(startOf(target));
      goTo(target, true);
    },
    startOver: () => playing.restore(startOf(index)),
    again: () => {
      playing.restore(newBoard(LESSON_PUZZLE.size));
      goTo(0, false);
    },
  };
}

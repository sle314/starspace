"use client";

import { ArrowLeft, ArrowRight, Lightbulb, RotateCcw, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  ControlGroup,
  DoneTitle,
  HintNote,
  LessonFrame,
  LessonHintText,
  LessonScreen,
  LessonTitle,
  PlayLink,
  RefusalNote,
  RefusalText,
  StepAnnouncement,
  StepControls,
  StepIdea,
  StepPanel,
  StepProgress,
  StepText,
} from "@/learn/lesson.style";
import { useLesson } from "@/learn/use-lesson";
import { PuzzleGrid } from "@/play/puzzle-grid";
import { Button } from "@/shared/ui/button";

/** A step-by-step lesson on one small puzzle: the rules, the controls, the reasoning, then
 * the rest left to the player. */
export function Lesson() {
  const t = useTranslations("learn");
  const tBoard = useTranslations("board");
  const {
    progress,
    text,
    idea,
    refusalText,
    refusalKey,
    hintText,
    hintKey,
    readsOn,
    first,
    finish,
    done,
    playing,
    nextButton,
    playLink,
    next,
    back,
    startOver,
    again,
  } = useLesson(t, tBoard);
  return (
    <LessonScreen>
      <LessonTitle>{t("title")}</LessonTitle>
      <StepPanel>
        <StepAnnouncement>
          {done ? (
            <>
              <DoneTitle>{t("doneTitle")}</DoneTitle>
              <StepText>{t("doneText")}</StepText>
            </>
          ) : (
            <>
              <StepProgress>{progress}</StepProgress>
              <StepText>{text}</StepText>
              {idea && <StepIdea>{idea}</StepIdea>}
            </>
          )}
        </StepAnnouncement>
        <HintNote>{hintText && <LessonHintText key={hintKey}>{hintText}</LessonHintText>}</HintNote>
      </StepPanel>
      <RefusalNote>
        {refusalText && <RefusalText key={refusalKey}>{refusalText}</RefusalText>}
      </RefusalNote>
      <LessonFrame>
        <PuzzleGrid
          size={playing.size}
          cells={playing.cells}
          solved={playing.solved}
          label={tBoard("grid")}
          registerCell={playing.registerCell}
          tap={playing.tap}
          moveFocus={playing.moveFocus}
          startDrag={playing.startDrag}
          moveDrag={playing.moveDrag}
        />
      </LessonFrame>
      <StepControls>
        {done ? (
          <>
            <Button variant="secondary" size="lg" onClick={again}>
              {t("again")}
            </Button>
            <PlayLink ref={playLink}>{t("play")}</PlayLink>
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              size="lg"
              onClick={back}
              disabled={first}
              focusableWhenDisabled
            >
              <ArrowLeft />
              {t("back")}
            </Button>
            {finish && (
              <ControlGroup>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={playing.showHint}
                  aria-label={tBoard("hint")}
                  title={tBoard("hint")}
                >
                  <Lightbulb />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={playing.undo}
                  aria-label={tBoard("undo")}
                  title={tBoard("undo")}
                >
                  <Undo2 />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={startOver}
                  aria-label={tBoard("restart")}
                  title={tBoard("restart")}
                >
                  <RotateCcw />
                </Button>
              </ControlGroup>
            )}
            {readsOn && (
              <Button ref={nextButton} size="lg" onClick={next}>
                {t("next")}
                <ArrowRight />
              </Button>
            )}
          </>
        )}
      </StepControls>
    </LessonScreen>
  );
}

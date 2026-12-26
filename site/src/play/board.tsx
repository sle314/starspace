import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Puzzle } from "@/game/puzzle";
import {
  BoardFrame,
  BoardHeader,
  BoardHeading,
  BoardMoves,
  BoardScreen,
  BoardStats,
  BoardTime,
  BoardTitle,
  GeneratingIcon,
  HintMessage,
  HintText,
  RulesReminder,
  SolvedAnnouncement,
  SolvedOverlay,
  SolvedStar,
  SolvedStats,
  SolvedTitle,
} from "@/play/board.style";
import { BoardTools } from "@/play/board-tools";
import { PuzzleGrid } from "@/play/puzzle-grid";
import { useBoard } from "@/play/use-board";
import { Button } from "@/shared/ui/button";

/** A puzzle in play, with its controls and the overlay shown once it is solved. */
export function Board({
  puzzle,
  generating,
  onBack,
  onNewPuzzle,
}: {
  puzzle: Puzzle;
  generating: boolean;
  onBack: () => void;
  onNewPuzzle: () => void;
}) {
  const t = useTranslations("board");
  const {
    title,
    grid,
    solved,
    moves,
    time,
    solvedStats,
    solvedAnnouncement,
    hintText,
    hintKey,
    nextButton,
    undo,
    restart,
    showHint,
  } = useBoard(puzzle, t);
  return (
    <BoardScreen>
      <BoardHeader>
        <Button variant="secondary" size="icon" onClick={onBack} aria-label={t("back")}>
          <ArrowLeft />
        </Button>
        <BoardHeading>
          <BoardTitle>{title}</BoardTitle>
          <BoardStats>
            <BoardMoves>{t("moves", { count: moves })}</BoardMoves>
            <BoardTime label={t("time")}>{time}</BoardTime>
          </BoardStats>
        </BoardHeading>
        <BoardTools onHint={showHint} onUndo={undo} onRestart={restart} />
      </BoardHeader>
      <HintMessage>{hintText && <HintText key={hintKey}>{hintText}</HintText>}</HintMessage>
      <BoardFrame>
        <PuzzleGrid grid={grid} />
        {solved && (
          <SolvedOverlay>
            <SolvedStar />
            <SolvedTitle>{t("solved")}</SolvedTitle>
            <SolvedStats>{solvedStats}</SolvedStats>
            <Button
              ref={nextButton}
              onClick={onNewPuzzle}
              disabled={generating}
              focusableWhenDisabled
            >
              {generating && <GeneratingIcon />}
              {generating ? t("generating") : t("next")}
            </Button>
          </SolvedOverlay>
        )}
      </BoardFrame>
      <SolvedAnnouncement>{solvedAnnouncement}</SolvedAnnouncement>
      <RulesReminder>{t("rules")}</RulesReminder>
    </BoardScreen>
  );
}

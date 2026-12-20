import { ArrowLeft, Lightbulb, RotateCcw, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Puzzle } from "@/game/puzzle";
import {
  BoardActions,
  BoardFrame,
  BoardGrid,
  BoardHeader,
  BoardHeading,
  BoardMoves,
  BoardScreen,
  BoardStats,
  BoardTime,
  BoardTitle,
  CellButton,
  CellMark,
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
    size,
    cells,
    solved,
    moves,
    time,
    solvedStats,
    solvedAnnouncement,
    hintText,
    hintKey,
    nextButton,
    registerCell,
    moveFocus,
    tap,
    startDrag,
    moveDrag,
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
          <BoardTitle>{t("title", { size })}</BoardTitle>
          <BoardStats>
            <BoardMoves>{t("moves", { count: moves })}</BoardMoves>
            <BoardTime label={t("time")}>{time}</BoardTime>
          </BoardStats>
        </BoardHeading>
        <BoardActions>
          <Button
            variant="secondary"
            size="icon"
            onClick={showHint}
            aria-label={t("hint")}
            title={t("hint")}
          >
            <Lightbulb />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            onClick={undo}
            aria-label={t("undo")}
            title={t("undo")}
          >
            <Undo2 />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            onClick={restart}
            aria-label={t("restart")}
            title={t("restart")}
          >
            <RotateCcw />
          </Button>
        </BoardActions>
      </BoardHeader>
      <HintMessage>{hintText && <HintText key={hintKey}>{hintText}</HintText>}</HintMessage>
      <BoardFrame>
        <BoardGrid
          size={size}
          solved={solved}
          label={t("grid")}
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
              highlighted={cell.inNamedRegion}
              solved={solved}
              label={cell.label}
              tabIndex={cell.tabIndex}
              ref={(element) => registerCell(cell.row, cell.col, element)}
              onClick={() => tap(cell.row, cell.col)}
              onKeyDown={(event) => moveFocus(cell.row, cell.col, event)}
            >
              <CellMark state={cell.state} conflict={cell.conflict} solved={solved} />
            </CellButton>
          ))}
        </BoardGrid>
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

import { Lightbulb, RotateCcw, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { ToolsRow } from "@/play/board-tools.style";
import { Button } from "@/shared/ui/button";

/** Hint, Undo and Start over, for the play board and the lesson's finish alike. */
export function BoardTools({
  onHint,
  onUndo,
  onRestart,
}: {
  onHint: () => void;
  onUndo: () => void;
  onRestart: () => void;
}) {
  const t = useTranslations("board");
  return (
    <ToolsRow>
      <Button
        variant="secondary"
        size="icon"
        onClick={onHint}
        aria-label={t("hint")}
        title={t("hint")}
      >
        <Lightbulb />
      </Button>
      <Button
        variant="secondary"
        size="icon"
        onClick={onUndo}
        aria-label={t("undo")}
        title={t("undo")}
      >
        <Undo2 />
      </Button>
      <Button
        variant="secondary"
        size="icon"
        onClick={onRestart}
        aria-label={t("restart")}
        title={t("restart")}
      >
        <RotateCcw />
      </Button>
    </ToolsRow>
  );
}

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  ControlsHelp,
  ControlsHelpItem,
  MenuBox,
  MenuControls,
  MenuHeading,
  MenuStatus,
  MenuTagline,
  MenuTitle,
  SizeLabel,
  SizeRow,
  SizeStepper,
  SizeValue,
  StartButton,
  StartIcon,
} from "@/play/menu.style";
import { useMenu } from "@/play/use-menu";
import { Button } from "@/shared/ui/button";

/** The start screen: pick a grid size and make a puzzle. */
export function Menu({
  size,
  canShrink,
  canGrow,
  generating,
  failed,
  returned,
  onShrink,
  onGrow,
  onStart,
}: {
  size: number;
  canShrink: boolean;
  canGrow: boolean;
  generating: boolean;
  failed: boolean;
  /** Shown in place of a board, so Start takes the focus. */
  returned: boolean;
  onShrink: () => void;
  onGrow: () => void;
  onStart: () => void;
}) {
  const t = useTranslations("menu");
  const { startButton } = useMenu(returned);
  return (
    <MenuBox>
      <MenuHeading>
        <MenuTitle>{t("title")}</MenuTitle>
        <MenuTagline>{t("tagline")}</MenuTagline>
      </MenuHeading>
      <MenuControls>
        <SizeRow>
          <SizeLabel>{t("size")}</SizeLabel>
          <SizeStepper>
            <Button
              variant="ghost"
              size="icon"
              onClick={onShrink}
              disabled={!canShrink || generating}
              aria-label={t("smaller")}
            >
              <Minus />
            </Button>
            <SizeValue>{t("sizeValue", { size })}</SizeValue>
            <Button
              variant="ghost"
              size="icon"
              onClick={onGrow}
              disabled={!canGrow || generating}
              aria-label={t("larger")}
            >
              <Plus />
            </Button>
          </SizeStepper>
        </SizeRow>
        <StartButton
          ref={startButton}
          size="lg"
          onClick={onStart}
          disabled={generating}
          focusableWhenDisabled
        >
          <StartIcon generating={generating} />
          {generating ? t("generating") : t("start")}
        </StartButton>
        <MenuStatus>{failed && t("failed")}</MenuStatus>
      </MenuControls>
      <ControlsHelp>
        <ControlsHelpItem>{t("tapOnce")}</ControlsHelpItem>
        <ControlsHelpItem>{t("tapTwice")}</ControlsHelpItem>
        <ControlsHelpItem>{t("tapThrice")}</ControlsHelpItem>
      </ControlsHelp>
    </MenuBox>
  );
}

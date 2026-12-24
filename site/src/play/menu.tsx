import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Level } from "@/game/logic";
import {
  ControlsHelp,
  ControlsHelpItem,
  LearnLink,
  LevelChoice,
  LevelGroup,
  LevelNote,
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
  StartIcon,
} from "@/play/menu.style";
import { useMenu } from "@/play/use-menu";
import { Button } from "@/shared/ui/button";

/** The start screen: pick a level and a grid size, and make a puzzle. */
export function Menu({
  size,
  level,
  shrinkDisabled,
  growDisabled,
  generating,
  failed,
  returned,
  onChooseLevel,
  onShrink,
  onGrow,
  onStart,
  onCancel,
}: {
  size: number;
  /** The player's choice, which a size may move to the nearest level it offers. */
  level: Level;
  shrinkDisabled: boolean;
  growDisabled: boolean;
  generating: boolean;
  failed: boolean;
  /** Shown in place of a board, so Start takes the focus. */
  returned: boolean;
  onChooseLevel: (level: Level) => void;
  onShrink: () => void;
  onGrow: () => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("menu");
  const { levelOptions, noLevels, levelNote, levelNoteId, hydrated, startButton, cancel } = useMenu(
    {
      returned,
      size,
      level,
      onCancel,
      t,
    },
  );
  return (
    <MenuBox>
      <MenuHeading>
        <MenuTitle>{t("title")}</MenuTitle>
        <MenuTagline>{t("tagline")}</MenuTagline>
      </MenuHeading>
      <MenuControls>
        <LevelGroup
          legend={t("level")}
          disabled={noLevels || generating}
          describedBy={levelNoteId}
          hydrated={hydrated}
        >
          {levelOptions.map((option) => (
            <LevelChoice
              key={option.level}
              checked={option.checked}
              disabled={option.disabled}
              onChoose={() => onChooseLevel(option.level)}
            >
              {option.label}
            </LevelChoice>
          ))}
        </LevelGroup>
        <SizeRow>
          <SizeLabel>{t("size")}</SizeLabel>
          <SizeStepper>
            <Button
              variant="ghost"
              size="icon"
              onClick={onShrink}
              disabled={shrinkDisabled}
              aria-label={t("smaller")}
            >
              <Minus />
            </Button>
            <SizeValue>{t("sizeValue", { size })}</SizeValue>
            <Button
              variant="ghost"
              size="icon"
              onClick={onGrow}
              disabled={growDisabled}
              aria-label={t("larger")}
            >
              <Plus />
            </Button>
          </SizeStepper>
        </SizeRow>
        <LevelNote id={levelNoteId}>{levelNote}</LevelNote>
        <Button
          ref={startButton}
          size="lg"
          onClick={onStart}
          disabled={generating}
          focusableWhenDisabled
        >
          <StartIcon generating={generating} />
          {generating ? t("generating") : t("start")}
        </Button>
        {generating && (
          <Button variant="ghost" onClick={cancel}>
            {t("cancel")}
          </Button>
        )}
        <MenuStatus>{failed && t("failed")}</MenuStatus>
      </MenuControls>
      <ControlsHelp>
        <ControlsHelpItem>{t("tapOnce")}</ControlsHelpItem>
        <ControlsHelpItem>{t("tapTwice")}</ControlsHelpItem>
        <ControlsHelpItem>{t("tapThrice")}</ControlsHelpItem>
        <ControlsHelpItem>{t("drag")}</ControlsHelpItem>
      </ControlsHelp>
      <LearnLink>{t("learn")}</LearnLink>
    </MenuBox>
  );
}

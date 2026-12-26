import { useEffect, useId, useRef, useState } from "react";
import type { Level } from "@/game/levels";
import { levelOptions, type MenuText } from "@/play/menu.helpers";

/** `returned`: the menu replaces a board, whose focused control is gone. */
export function useMenu({
  returned,
  size,
  level,
  onCancel,
  t,
}: {
  returned: boolean;
  size: number;
  level: Level;
  onCancel: () => void;
  t: MenuText;
}) {
  const startButton = useRef<HTMLButtonElement>(null);
  const levelNoteId = useId();
  // Set once the radios answer clicks; a click before that is lost, which tests wait out.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    if (returned) startButton.current?.focus();
  }, [returned]);
  return {
    ...levelOptions(size, level, t),
    levelNoteId,
    hydrated,
    startButton,
    // Cancel disappears once pressed, so the focus moves to Start rather than being lost.
    cancel: () => {
      onCancel();
      startButton.current?.focus();
    },
  };
}

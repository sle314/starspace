import { useEffect, useRef } from "react";

/** `returned`: the menu replaces a board, whose focused control is gone. */
export function useMenu(returned: boolean, onCancel: () => void) {
  const startButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (returned) startButton.current?.focus();
  }, [returned]);
  return {
    startButton,
    // Cancel disappears once pressed, so the focus moves to Start rather than being lost.
    cancel: () => {
      onCancel();
      startButton.current?.focus();
    },
  };
}

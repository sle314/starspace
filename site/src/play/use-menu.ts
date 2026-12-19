import { useEffect, useRef } from "react";

/** `returned`: the menu replaces a board, whose focused control is gone. */
export function useMenu(returned: boolean) {
  const startButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (returned) startButton.current?.focus();
  }, [returned]);
  return { startButton };
}

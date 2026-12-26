import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import type { PuzzleName } from "@/game/puzzle";
import { addressAction, type ShownPuzzle } from "@/play/game.helpers";

/** Keeps the game on the puzzle the address names as it changes, as Back and Forward do:
 * `onOpen` makes a newly named puzzle, `onLeave` goes back to the menu, `onKeep` stops making
 * a puzzle and keeps the board on screen. */
export function usePuzzleAddress({
  shown,
  busy,
  onOpen,
  onLeave,
  onKeep,
}: {
  shown: ShownPuzzle | null;
  busy: boolean;
  onOpen: (puzzle: PuzzleName) => void;
  onLeave: () => void;
  onKeep: () => void;
}) {
  const search = useSearchParams().toString();
  const previous = useRef(search);
  const follow = useEffectEvent((from: string, to: string) => {
    const action = addressAction(from, to, shown, busy);
    if (action.type === "open")
      onOpen({ size: action.size, seed: action.seed, level: action.level });
    if (action.type === "leave") onLeave();
    if (action.type === "keep") onKeep();
  });
  useEffect(() => {
    follow(previous.current, search);
    previous.current = search;
  }, [search]);
}

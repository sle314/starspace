import type { PuzzleName } from "@/game/puzzle";
import type { ShownPuzzle } from "@/play/game.helpers";
import { usePuzzleAddress } from "@/play/use-puzzle-address";

/** Shows nothing; opens the puzzle the address names, or the menu when it names none. */
export function PuzzleAddress(props: {
  shown: ShownPuzzle | null;
  busy: boolean;
  onOpen: (puzzle: PuzzleName) => void;
  onLeave: () => void;
  onKeep: () => void;
}) {
  usePuzzleAddress(props);
  return null;
}

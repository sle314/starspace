import type { Puzzle } from "@/game/puzzle";
import { usePuzzleAddress } from "@/play/use-puzzle-address";

/** Shows nothing; opens the puzzle the address names, or the menu when it names none. */
export function PuzzleAddress(props: {
  shown: Pick<Puzzle, "size" | "seed"> | null;
  busy: boolean;
  onOpen: (size: number, seed: number) => void;
  onLeave: () => void;
  onKeep: () => void;
}) {
  usePuzzleAddress(props);
  return null;
}

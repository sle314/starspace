import { usePuzzleAddress } from "@/play/use-puzzle-address";

/** Shows nothing; takes the player back to the menu when the address loses its puzzle. */
export function PuzzleAddress({ onLeave }: { onLeave: () => void }) {
  usePuzzleAddress(onLeave);
  return null;
}

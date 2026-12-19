import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import { requestedPuzzle } from "@/play/game.helpers";

/** Calls `onLeave` when the address stops naming a puzzle, as a link to "/" does. */
export function usePuzzleAddress(onLeave: () => void) {
  const search = useSearchParams().toString();
  const named = requestedPuzzle(search) !== null;
  // Next updates the search params a moment after a new board shows, so only a change from
  // naming a puzzle to naming none counts as leaving.
  const wasNamed = useRef(named);
  const leave = useEffectEvent(onLeave);
  useEffect(() => {
    if (wasNamed.current && !named) leave();
    wasNamed.current = named;
  }, [named]);
}

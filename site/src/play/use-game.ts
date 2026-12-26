import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Level } from "@/game/levels";
import { effectiveLevel } from "@/game/levels";
import { MAX_SIZE, MIN_SIZE, type Puzzle, type PuzzleName } from "@/game/puzzle";
import {
  clampSize,
  DEFAULT_SIZE,
  puzzleSearch,
  requestedPuzzle,
  workerCount,
} from "@/play/game.helpers";
import { chosenLevel, DEFAULT_LEVEL, storeLevel } from "@/play/level";
import {
  CancelledError,
  generateInWorkers,
  type PuzzleJob,
  randomSeed,
} from "@/play/puzzle-workers";
import { errorMessage } from "@/shared/error-message";

type Status = "idle" | "generating" | "failed";

export function useGame() {
  const [size, setSize] = useState(DEFAULT_SIZE);
  // The player's own choice, kept as it is when a size moves it to another level.
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [returnedToMenu, setReturnedToMenu] = useState(false);
  const job = useRef<PuzzleJob | null>(null);

  const showMenu = () => {
    setPuzzle(null);
    setReturnedToMenu(true);
    window.history.replaceState(null, "", window.location.pathname);
  };

  /** Makes a puzzle; a random one gets a second try on a fresh seed, a requested one doesn't. */
  const load = async (puzzleSize: number, seed: number | null, level: Level | null) => {
    job.current?.cancel();
    setStatus("generating");
    const attempts = seed === null ? [randomSeed(), randomSeed()] : [seed];
    // Extra workers try neighbouring seeds, so a requested seed gets one, to make that very puzzle.
    const workers = seed === null ? workerCount(puzzleSize, navigator.hardwareConcurrency) : 1;
    for (const attempt of attempts) {
      try {
        // Inside the try: a browser that can't start a worker throws here.
        const current = generateInWorkers(puzzleSize, attempt, level, workers);
        job.current = current;
        const made = await current.result;
        setPuzzle(made);
        setStatus("idle");
        window.history.replaceState(null, "", puzzleSearch(made));
        return;
      } catch (error) {
        if (error instanceof CancelledError) return;
        console.warn("puzzle_generation_failed", {
          size: puzzleSize,
          seed: attempt,
          level,
          message: errorMessage(error),
        });
      }
    }
    // The menu is where a failure is shown, also when it came from a solved board.
    showMenu();
    setStatus("failed");
  };

  const open = ({ size: puzzleSize, seed, level }: PuzzleName) => {
    setSize(puzzleSize);
    void load(puzzleSize, seed, level);
  };

  /** Stops any puzzle being made, leaving the board or menu on screen as it is. */
  const stop = () => {
    job.current?.cancel();
    setStatus("idle");
  };

  /** Stops any puzzle being made and shows the menu. */
  const leave = () => {
    stop();
    showMenu();
  };

  // Opens the puzzle the address names, if any, so a reload keeps the same puzzle.
  const openRequested = useEffectEvent(() => {
    const requested = requestedPuzzle(window.location.search);
    if (requested) open(requested);
  });
  // Read after the first render, so the page prerendered with the default still matches.
  useEffect(() => setLevel(chosenLevel()), []);
  useEffect(() => {
    openRequested();
    return () => job.current?.cancel();
  }, []);

  const generating = status === "generating";
  return {
    size,
    puzzle,
    boardKey: puzzle ? puzzleSearch(puzzle) : "",
    generating,
    failed: status === "failed",
    returnedToMenu,
    shrinkDisabled: generating || size <= MIN_SIZE,
    growDisabled: generating || size >= MAX_SIZE,
    shrink: () => setSize((current) => clampSize(current - 1)),
    grow: () => setSize((current) => clampSize(current + 1)),
    level,
    chooseLevel: (choice: Level) => {
      setLevel(choice);
      storeLevel(choice);
    },
    start: () => void load(size, null, effectiveLevel(size, level)),
    // The menu's level, also on a board a link opened: that was someone else's pick.
    newPuzzle: () => {
      const nextSize = puzzle?.size ?? size;
      void load(nextSize, null, effectiveLevel(nextSize, level));
    },
    open,
    back: leave,
    cancel: leave,
    keep: stop,
  };
}

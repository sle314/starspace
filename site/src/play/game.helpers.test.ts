import { describe, expect, it } from "vitest";
import {
  addressAction,
  clampSize,
  puzzleSearch,
  requestedPuzzle,
  workerCount,
} from "@/play/game.helpers";

describe("clampSize", () => {
  it("keeps sizes between 4 and 16", () => {
    expect(clampSize(3)).toBe(4);
    expect(clampSize(9)).toBe(9);
    expect(clampSize(17)).toBe(16);
  });
});

describe("workerCount", () => {
  it("uses one worker for small grids", () => {
    expect(workerCount(10, 16)).toBe(1);
  });

  it("races more workers on big grids the more cores there are", () => {
    expect(workerCount(11, 1)).toBe(1);
    expect(workerCount(11, 2)).toBe(1);
    expect(workerCount(11, 4)).toBe(2);
    expect(workerCount(16, 8)).toBe(3);
  });

  it("uses one worker when the machine doesn't say how many cores it has", () => {
    expect(workerCount(16, undefined)).toBe(1);
  });
});

describe("puzzle addresses", () => {
  it("round-trips a size and seed", () => {
    const search = puzzleSearch({ size: 7, seed: 4_000_000_000 });
    expect(search).toBe("?size=7&seed=4000000000");
    expect(requestedPuzzle(search)).toEqual({ size: 7, seed: 4_000_000_000, level: null });
  });

  it("round-trips a level, and leaves it out for a puzzle made without one", () => {
    const search = puzzleSearch({ size: 8, seed: 123, level: "hard" });
    expect(search).toBe("?size=8&level=hard&seed=123");
    expect(requestedPuzzle(search)).toEqual({ size: 8, seed: 123, level: "hard" });
    expect(puzzleSearch({ size: 8, seed: 123, level: undefined })).toBe("?size=8&seed=123");
  });

  it("reads an unknown level as none, as before levels", () => {
    expect(requestedPuzzle("?size=8&level=expert&seed=1")).toEqual({
      size: 8,
      seed: 1,
      level: null,
    });
    expect(requestedPuzzle("?size=8&level=&seed=1")).toEqual({ size: 8, seed: 1, level: null });
  });

  it("moves a level the size doesn't offer to the nearest one it does, and writes that", () => {
    const easy = requestedPuzzle("?size=4&level=hard&seed=5");
    expect(easy).toEqual({ size: 4, seed: 5, level: "easy" });
    expect(easy && puzzleSearch(easy)).toBe("?size=4&level=easy&seed=5");
    expect(requestedPuzzle("?size=11&level=easy&seed=5")).toEqual({
      size: 11,
      seed: 5,
      level: "hard",
    });
    const none = requestedPuzzle("?size=14&level=hard&seed=5");
    expect(none).toEqual({ size: 14, seed: 5, level: null });
    expect(none && puzzleSearch(none)).toBe("?size=14&seed=5");
  });

  it("ignores missing or out-of-range values", () => {
    expect(requestedPuzzle("")).toBeNull();
    expect(requestedPuzzle("?size=5")).toBeNull();
    expect(requestedPuzzle("?size=30&seed=1")).toBeNull();
    expect(requestedPuzzle("?size=5&seed=-1")).toBeNull();
    expect(requestedPuzzle("?size=5&seed=1.5")).toBeNull();
    expect(requestedPuzzle("?size=five&seed=1")).toBeNull();
    expect(requestedPuzzle("?size=5&seed=")).toBeNull();
    expect(requestedPuzzle("?size=0x5&seed=1")).toBeNull();
    expect(requestedPuzzle("?size=5&seed=1e3")).toBeNull();
    expect(requestedPuzzle("?size=5&seed=4294967296")).toBeNull();
  });
});

describe("addressAction", () => {
  const shown = { size: 6, seed: 2024 };

  it("does nothing while the address stays the same", () => {
    // Right after a board opens from the menu, the address still reads "/" for a moment.
    expect(addressAction("", "", shown, false)).toEqual({ type: "stay" });
    // Right after New puzzle shows a board, the address still names the last one.
    expect(
      addressAction("?size=6&seed=2024", "?size=6&seed=2024", { size: 6, seed: 7 }, false),
    ).toEqual({ type: "stay" });
  });

  it("opens a puzzle the address newly names", () => {
    expect(addressAction("", "?size=6&seed=2024", null, false)).toEqual({
      type: "open",
      size: 6,
      seed: 2024,
      level: null,
    });
    expect(
      addressAction("?size=6&seed=7", "?size=6&seed=2024", { size: 6, seed: 7 }, false),
    ).toEqual({ type: "open", size: 6, seed: 2024, level: null });
  });

  it("opens again when only the level changes", () => {
    expect(
      addressAction("?size=6&seed=2024", "?size=6&level=easy&seed=2024", shown, false),
    ).toEqual({ type: "open", size: 6, seed: 2024, level: "easy" });
    expect(
      addressAction(
        "?size=6&level=easy&seed=2024",
        "?size=6&seed=2024",
        { size: 6, seed: 2024, level: "easy" },
        false,
      ),
    ).toEqual({ type: "open", size: 6, seed: 2024, level: null });
    expect(
      addressAction("", "?size=6&level=easy&seed=2024", { ...shown, level: "easy" }, false),
    ).toEqual({ type: "stay" });
  });

  it("keeps a board the address has just caught up with", () => {
    expect(addressAction("", "?size=6&seed=2024", shown, false)).toEqual({ type: "stay" });
  });

  it("stops making a puzzle when the address goes back to the board on screen", () => {
    // Back asked for another puzzle; Forward returns to this one before it is made.
    expect(addressAction("?size=6&seed=7", "?size=6&seed=2024", shown, true)).toEqual({
      type: "keep",
    });
  });

  it("goes back to the menu when the address stops naming a puzzle", () => {
    expect(addressAction("?size=6&seed=2024", "", shown, false)).toEqual({ type: "leave" });
    // Also while one is being made, which stops it.
    expect(addressAction("?size=6&seed=2024", "", null, true)).toEqual({ type: "leave" });
  });

  it("stays on the menu when the address names nothing to leave", () => {
    expect(addressAction("?size=6&seed=2024", "", null, false)).toEqual({ type: "stay" });
    expect(addressAction("?size=6&seed=2024", "?size=99&seed=1", null, false)).toEqual({
      type: "stay",
    });
  });
});

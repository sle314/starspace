import { describe, expect, it } from "vitest";
import { clampSize, puzzleSearch, requestedPuzzle, workerCount } from "@/play/game.helpers";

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
    expect(requestedPuzzle(search)).toEqual({ size: 7, seed: 4_000_000_000 });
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

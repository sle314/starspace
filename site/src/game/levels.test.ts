import { describe, expect, it } from "vitest";
import { effectiveLevel, levelsAt, offersLevel } from "@/game/levels";

describe("levelsAt", () => {
  it("offers each level only at the sizes it is made at", () => {
    expect(levelsAt(4)).toEqual(["easy"]);
    expect(levelsAt(5)).toEqual(["easy", "medium", "hard"]);
    expect(levelsAt(8)).toEqual(["easy", "medium", "hard"]);
    expect(levelsAt(9)).toEqual(["medium", "hard"]);
    expect(levelsAt(10)).toEqual(["hard"]);
    expect(levelsAt(11)).toEqual(["hard"]);
    expect(levelsAt(12)).toEqual([]);
    expect(levelsAt(16)).toEqual([]);
    expect(offersLevel(4, "medium")).toBe(false);
  });
});

describe("effectiveLevel", () => {
  it("keeps a level the size offers", () => {
    expect(effectiveLevel(6, "easy")).toBe("easy");
    expect(effectiveLevel(6, "hard")).toBe("hard");
  });

  it("moves to the nearest level the size offers", () => {
    expect(effectiveLevel(4, "medium")).toBe("easy");
    expect(effectiveLevel(4, "hard")).toBe("easy");
    expect(effectiveLevel(9, "easy")).toBe("medium");
    expect(effectiveLevel(10, "easy")).toBe("hard");
    expect(effectiveLevel(11, "medium")).toBe("hard");
  });

  it("gives no level where the size offers none", () => {
    expect(effectiveLevel(12, "medium")).toBeNull();
    expect(effectiveLevel(16, "easy")).toBeNull();
  });
});

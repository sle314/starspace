import { describe, expect, it } from "vitest";
import { levelsAt, offersLevel } from "@/game/levels";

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

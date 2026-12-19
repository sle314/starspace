import { describe, expect, it } from "vitest";
import { seededRandom, shuffle } from "@/game/random";

describe("seededRandom", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    const first = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(first);
    expect(Array.from({ length: 5 }, seededRandom(43))).not.toEqual(first);
  });

  it("stays in [0, 1)", () => {
    const random = seededRandom(7);
    for (let i = 0; i < 1000; i++) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("shuffle", () => {
  it("keeps every item", () => {
    const items = [1, 2, 3, 4, 5, 6];
    shuffle(items, seededRandom(1));
    expect([...items].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

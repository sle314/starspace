import { beforeEach, describe, expect, it, vi } from "vitest";

type LevelModule = typeof import("@/play/level");

const refused = () => {
  throw new DOMException("storage refused", "QuotaExceededError");
};

function fakeStorage(saved: Record<string, string>, { writable }: { writable: boolean }) {
  const items = new Map(Object.entries(saved));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: writable ? (key: string, value: string) => void items.set(key, value) : refused,
  };
}

// A fresh module per load, like a new page: the page-only choice is module state.
async function loadLevel(storage: object): Promise<LevelModule> {
  vi.resetModules();
  vi.stubGlobal("localStorage", storage);
  return import("@/play/level");
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

describe("level", () => {
  it("saves a choice and reads it back on the next page", async () => {
    const storage = fakeStorage({}, { writable: true });
    (await loadLevel(storage)).storeLevel("hard");
    expect(storage.items.get("level")).toBe("hard");
    expect((await loadLevel(storage)).chosenLevel()).toBe("hard");
  });

  it("reads medium when nothing, or something unknown, is stored", async () => {
    expect((await loadLevel(fakeStorage({}, { writable: true }))).chosenLevel()).toBe("medium");
    const unknown = fakeStorage({ level: "expert" }, { writable: true });
    expect((await loadLevel(unknown)).chosenLevel()).toBe("medium");
  });

  it("reads medium when storage can't be read", async () => {
    const blocked = { getItem: refused, setItem: refused };
    expect((await loadLevel(blocked)).chosenLevel()).toBe("medium");
  });

  it("keeps a choice storage refused for the rest of the page", async () => {
    const storage = fakeStorage({ level: "easy" }, { writable: false });
    const level = await loadLevel(storage);
    level.storeLevel("hard");
    expect(level.chosenLevel()).toBe("hard");
    expect((await loadLevel(storage)).chosenLevel()).toBe("easy");
  });
});

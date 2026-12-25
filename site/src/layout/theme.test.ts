import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeStorage, refused } from "@/shared/fake-storage";

type ThemeModule = typeof import("@/layout/theme");

const toggleDark = vi.fn();
const listeners = { addEventListener: () => {}, removeEventListener: () => {} };

// A fresh module per load, like a new page: the page-only choice is module state.
async function loadTheme(storage: object): Promise<ThemeModule> {
  vi.resetModules();
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("matchMedia", () => ({ matches: false, ...listeners }));
  vi.stubGlobal("document", { documentElement: { classList: { toggle: toggleDark } } });
  vi.stubGlobal("window", { dispatchEvent: () => true, ...listeners });
  return import("@/layout/theme");
}

beforeEach(() => {
  vi.unstubAllGlobals();
  toggleDark.mockClear();
});

describe("theme", () => {
  it("saves a choice and reads it back on the next page", async () => {
    const storage = fakeStorage({}, { writable: true });
    (await loadTheme(storage)).applyTheme("dark");
    expect((await loadTheme(storage)).chosenTheme()).toBe("dark");
  });

  it("forgets the saved choice when set back to system", async () => {
    const storage = fakeStorage({ theme: "dark" }, { writable: true });
    (await loadTheme(storage)).applyTheme("system");
    expect(storage.items.has("theme")).toBe(false);
  });

  it("keeps a choice storage refused to save over the one it still holds", async () => {
    const theme = await loadTheme(fakeStorage({ theme: "light" }, { writable: false }));
    theme.applyTheme("dark");
    expect(theme.chosenTheme()).toBe("dark");
    expect(toggleDark).toHaveBeenLastCalledWith("dark", true);
  });

  it("falls back to the system theme when storage can't be read", async () => {
    const theme = await loadTheme({ getItem: refused });
    expect(theme.chosenTheme()).toBe("system");
  });

  it("paints the chosen theme as soon as something subscribes", async () => {
    const theme = await loadTheme(fakeStorage({ theme: "dark" }, { writable: true }));
    const unsubscribe = theme.subscribeToTheme(() => {});
    expect(toggleDark).toHaveBeenLastCalledWith("dark", true);
    unsubscribe();
  });
});

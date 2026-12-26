import { beforeEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "@/testing/storage.fixture";

type ThemeModule = typeof import("@/layout/theme");

const toggleDark = vi.fn();
const listeners = { addEventListener: () => {}, removeEventListener: () => {} };

// A fresh module per load, like a new page: the page-only choice is module state.
async function loadTheme(storage: object, { systemDark = false } = {}): Promise<ThemeModule> {
  vi.resetModules();
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("matchMedia", () => ({ matches: systemDark, ...listeners }));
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
    const storage = memoryStorage();
    (await loadTheme(storage)).applyTheme("dark");
    expect((await loadTheme(storage)).chosenTheme()).toBe("dark");
  });

  it("paints the chosen theme as soon as something subscribes", async () => {
    const theme = await loadTheme(memoryStorage({ theme: "dark" }));
    const unsubscribe = theme.subscribeToTheme(() => {});
    expect(toggleDark).toHaveBeenLastCalledWith("dark", true);
    unsubscribe();
  });
});

const headScriptCases: [saved: Record<string, string>, systemDark: boolean, dark: boolean][] = [
  [{ theme: "dark" }, false, true],
  [{ theme: "light" }, true, false],
  [{ theme: "system" }, true, true],
  [{}, false, false],
];

// The head script repeats the module's logic as a string, so a drift between them would flash.
describe("head script", () => {
  it("paints every saved choice as the app does", async () => {
    for (const [saved, systemDark, dark] of headScriptCases) {
      toggleDark.mockClear();
      const theme = await loadTheme(memoryStorage(saved), { systemDark });
      new Function(theme.themeScript)();
      theme.paintChosenTheme();
      expect(toggleDark.mock.calls).toEqual([
        ["dark", dark],
        ["dark", dark],
      ]);
    }
  });
});

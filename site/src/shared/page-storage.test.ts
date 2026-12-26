import { afterEach, describe, expect, it, vi } from "vitest";
import { pageStorage, tabStorage } from "@/shared/page-storage";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("pageStorage", () => {
  it("is null when the browser blocks site data", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
    try {
      expect(pageStorage()).toBeNull();
    } finally {
      if (original) Object.defineProperty(globalThis, "localStorage", original);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }
    expect(warn).toHaveBeenCalledWith("storage_unavailable", {
      storage: "localStorage",
      error: "The operation is insecure.",
    });
  });
});

describe("tabStorage", () => {
  it("hands back the tab's storage, not the page's", () => {
    const tab = { getItem: () => null };
    vi.stubGlobal("sessionStorage", tab);
    vi.stubGlobal("localStorage", { getItem: () => null });
    expect(tabStorage()).toBe(tab);
  });
});

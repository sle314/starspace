import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { levelOptions } from "@/play/menu.helpers";
import messages from "../../messages/en.json";

const t = createTranslator({ locale: "en", messages, namespace: "menu" });
const summary = (size: number, choice: "easy" | "medium" | "hard") => {
  const { levelOptions: options, noLevels, levelNote } = levelOptions(size, choice, t);
  return {
    checked: options.find((option) => option.checked)?.label ?? null,
    disabled: options.filter((option) => option.disabled).map((option) => option.label),
    noLevels,
    levelNote,
  };
};

describe("levelOptions", () => {
  it("names the three levels and checks the one chosen where the size offers it", () => {
    expect(levelOptions(6, "hard", t).levelOptions.map((option) => option.label)).toEqual([
      "Easy",
      "Medium",
      "Hard",
    ]);
    expect(summary(6, "hard")).toEqual({
      checked: "Hard",
      disabled: [],
      noLevels: false,
      levelNote: null,
    });
  });

  it("checks the level Start will make, disables those the size doesn't offer, and says why", () => {
    expect(summary(4, "medium")).toEqual({
      checked: "Easy",
      disabled: ["Medium", "Hard"],
      noLevels: false,
      levelNote: "Medium starts at 5 × 5, so this is Easy.",
    });
    expect(summary(9, "easy")).toEqual({
      checked: "Medium",
      disabled: ["Easy"],
      noLevels: false,
      levelNote: "Easy goes up to 8 × 8, so this is Medium.",
    });
    expect(summary(11, "easy")).toEqual({
      checked: "Hard",
      disabled: ["Easy", "Medium"],
      noLevels: false,
      levelNote: "Easy goes up to 8 × 8, so this is Hard.",
    });
  });

  it("checks none and says so from 12 × 12 up", () => {
    expect(summary(12, "medium")).toEqual({
      checked: null,
      disabled: ["Easy", "Medium", "Hard"],
      noLevels: true,
      levelNote: messages.menu.noLevels,
    });
  });
});

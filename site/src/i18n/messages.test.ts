import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "../../messages/en.json";

describe("messages", () => {
  const t = createTranslator({ locale: "en", messages });

  it("pluralises move counts", () => {
    expect(t("board.moves", { count: 0 })).toBe("No moves yet");
    expect(t("board.moves", { count: 1 })).toBe("1 move");
    expect(t("board.moves", { count: 1200 })).toBe("1,200 moves");
  });

  it("names a cell for screen readers", () => {
    expect(t("board.cell", { row: 2, col: 3, region: 4, state: "star" })).toBe(
      "Row 2, column 3, region 4, star",
    );
  });
});

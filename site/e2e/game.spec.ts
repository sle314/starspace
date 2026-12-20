import { expect, type Page, test } from "@playwright/test";
import messages from "../messages/en.json" with { type: "json" };
import { generatePuzzle } from "../src/game/generator";

const cell = (page: Page, row: number, col: number) =>
  page.getByRole("button", { name: new RegExp(`^Row ${row}, column ${col}, `) });

/** Checks that the board shows the puzzle the address names, cell by cell. */
async function expectBoardOfAddress(page: Page) {
  const params = new URL(page.url()).searchParams;
  const puzzle = generatePuzzle(Number(params.get("size")), Number(params.get("seed")));
  await expect(
    page.getByRole("heading", { name: `${puzzle.size} × ${puzzle.size}` }),
  ).toBeVisible();
  for (const [row, line] of puzzle.regions.entries()) {
    for (const [col, region] of line.entries()) {
      await expect(cell(page, row + 1, col + 1)).toHaveAccessibleName(
        new RegExp(`, region ${region + 1}, `),
      );
    }
  }
}

test("a new puzzle can be made, and a cell cycles through cross, star and clear", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: messages.menu.title })).toBeVisible();
  await page.getByRole("button", { name: messages.menu.larger }).click();
  await expect(page.getByText("6 × 6")).toBeVisible();
  await page.getByRole("button", { name: messages.menu.start }).click();

  await expect(page.getByRole("heading", { name: "6 × 6" })).toBeVisible();
  await expect(page).toHaveURL(/\?size=6&seed=\d+$/);
  await expect(page.getByRole("button", { name: /^Row \d+, column \d+, / })).toHaveCount(36);

  const first = cell(page, 1, 1);
  await expect(first).toHaveAccessibleName(/, empty$/);
  await first.click();
  await expect(first).toHaveAccessibleName(/, crossed out$/);
  await first.click();
  await expect(first).toHaveAccessibleName(/, star$/);
  await expect(cell(page, 1, 2)).toHaveAccessibleName(/, ruled out$/);
  // A ruled-out cell looks crossed, so a tap puts a star there, as on a cross.
  await cell(page, 1, 2).click();
  await expect(cell(page, 1, 2)).toHaveAccessibleName(/, star breaking a rule$/);
  await cell(page, 1, 2).click();
  await expect(cell(page, 1, 2)).toHaveAccessibleName(/, ruled out$/);
  await first.click();
  await expect(first).toHaveAccessibleName(/, empty$/);
  await expect(cell(page, 1, 2)).toHaveAccessibleName(/, empty$/);
  await expect(page.getByText("5 moves")).toBeVisible();

  await page.getByRole("button", { name: messages.board.hint }).click();
  await expect(page.getByRole("status").filter({ hasText: /\w/ })).toBeVisible();

  await page.getByRole("button", { name: messages.board.back }).click();
  await expect(page.getByRole("heading", { name: messages.menu.title })).toBeVisible();
  // The focused Back button is gone with the board, so the focus goes to Start.
  await expect(page.getByRole("button", { name: messages.menu.start })).toBeFocused();
  await expect(page).toHaveURL(/\/$/);
});

test("a seeded puzzle can be solved, and survives a reload", async ({ page }) => {
  const puzzle = generatePuzzle(6, 2024);
  await page.goto("/?size=6&seed=2024");
  await expect(page.getByRole("heading", { name: "6 × 6" })).toBeVisible();

  const stars = puzzle.solution.flatMap((line, row) =>
    line.flatMap((star, col) => (star ? [[row + 1, col + 1] as const] : [])),
  );
  expect(stars).toHaveLength(6);
  await cell(page, 1, 1).click();
  await expect(page.getByText("1 move")).toBeVisible();
  // A reload makes the same puzzle again, on a fresh board.
  await page.reload();
  await expect(page.getByText("No moves yet")).toBeVisible();

  for (const [row, col] of stars) {
    await cell(page, row, col).click();
    await cell(page, row, col).click();
  }
  await expect(page.getByRole("status").filter({ hasText: messages.board.solved })).toHaveCount(1);
  await expect(page.getByRole("button", { name: messages.board.next })).toBeFocused();
  await expect(page.getByText(`${stars.length * 2} moves`)).toBeVisible();

  await page.getByRole("button", { name: messages.board.next }).click();
  await expect(page.getByText(messages.board.solved, { exact: true })).toHaveCount(0);
  await expect(page.getByText("No moves yet")).toBeVisible();
  await expect(page).not.toHaveURL(/seed=2024$/);
});

test("a board can be played from the keyboard, with undo and start over", async ({ page }) => {
  await page.goto("/?size=6&seed=2024");
  await expect(cell(page, 1, 1)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(cell(page, 1, 2)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  const target = cell(page, 2, 2);
  await expect(target).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(target).toHaveAccessibleName(/, crossed out$/);
  await page.keyboard.press("Space");
  await expect(target).toHaveAccessibleName(/, star$/);
  await page.keyboard.press("End");
  await expect(cell(page, 2, 6)).toBeFocused();

  // A cross and the star on top of it are one step back.
  await page.getByRole("button", { name: messages.board.undo }).click();
  await expect(target).toHaveAccessibleName(/, empty$/);

  await target.press("Enter");
  await target.press("Enter");
  await expect(target).toHaveAccessibleName(/, star$/);
  await page.getByRole("button", { name: messages.board.restart }).click();
  await expect(target).toHaveAccessibleName(/, empty$/);
  await page.getByRole("button", { name: messages.board.undo }).click();
  await expect(target).toHaveAccessibleName(/, star$/);
  await expect(page.getByText("7 moves")).toBeVisible();

  // The site's name links to "/", which leaves the puzzle for the menu.
  await page.getByRole("link", { name: messages.site.name }).click();
  await expect(page.getByRole("heading", { name: messages.menu.title })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("Back and Forward follow the address between boards and the menu", async ({ page }) => {
  await page.goto("/?size=6&seed=2024");
  await expect(page.getByText("No moves yet")).toBeVisible();
  await page.getByRole("link", { name: messages.site.name }).click();
  await expect(page.getByRole("heading", { name: messages.menu.title })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\?size=6&seed=2024$/);
  await expectBoardOfAddress(page);

  await page.goForward();
  await expect(page.getByRole("heading", { name: messages.menu.title })).toBeVisible();
  // A new puzzle takes over the menu's history entry; Back then returns to the 2024 board.
  await page.getByRole("button", { name: messages.menu.start }).click();
  await expect(page).toHaveURL(/\?size=6&seed=\d+$/);
  await expect(page).not.toHaveURL(/seed=2024$/);
  await expectBoardOfAddress(page);
  await page.goBack();
  await expect(page).toHaveURL(/\?size=6&seed=2024$/);
  await expectBoardOfAddress(page);
});

test("the theme can be switched to dark", async ({ page }) => {
  await page.goto("/");
  const themeButton = page.getByRole("button", { name: /Change theme/ });
  await themeButton.click(); // system → light
  await themeButton.click(); // light → dark
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("an unknown address shows the not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: messages.notFound.title })).toBeVisible();
});

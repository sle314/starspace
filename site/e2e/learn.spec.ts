import type { Locator, Page } from "@playwright/test";
import messages from "../messages/en.json" with { type: "json" };
import { LESSON_STEPS } from "../src/learn/lesson-steps";
import { expect, test } from "./csp";

const cell = (page: Page, row: number, col: number) =>
  page.getByRole("button", { name: new RegExp(`^Row ${row}, column ${col}, `) });
const next = (page: Page) => page.getByRole("button", { name: messages.learn.next });
const progress = (page: Page, step: number) =>
  page.getByText(`Step ${step} of ${LESSON_STEPS.length}`, { exact: true });

/** Where `target` sits once its own animations, such as the grid zooming in, are over. */
async function settledBox(target: Locator) {
  await target.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  );
  return target.boundingBox();
}

/** Presses Enter on a cell, from the keyboard, until its name ends with `state`. */
async function markWithEnter(target: Locator, state: RegExp) {
  for (let press = 0; press < 3; press++) {
    if (state.test((await target.getAttribute("aria-label")) ?? "")) return;
    await target.press("Enter");
  }
  await expect(target).toHaveAccessibleName(state);
}

test("the lesson can be gone through from the keyboard alone", async ({ page }) => {
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: messages.learn.title })).toBeVisible();
  await expect(progress(page, 1)).toBeVisible();
  await expect(page.getByRole("button", { name: messages.learn.back })).toBeDisabled();

  // The rules: each read step hands the focus on to Next.
  await next(page).focus();
  for (let step = 1; step <= 4; step++) {
    await expect(progress(page, step)).toBeVisible();
    await expect(next(page)).toBeFocused();
    await page.keyboard.press("Enter");
  }

  // The controls: the focus lands on each step's first highlighted cell.
  await expect(progress(page, 5)).toBeVisible();
  await expect(cell(page, 1, 1)).toBeFocused();
  await expect(cell(page, 1, 1)).toHaveAccessibleName(/, empty, highlighted$/);
  await page.keyboard.press("Enter");
  await expect(progress(page, 6)).toBeVisible();
  await expect(cell(page, 2, 3)).toBeFocused();
  // The drag step taken with Enter on each cell, as a keyboard player has to.
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(progress(page, 7)).toBeVisible();
  await expect(cell(page, 4, 5)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");

  // The techniques, as hints give them, with the repeats crossed out on Next.
  await expect(progress(page, 8)).toBeVisible();
  await expect(cell(page, 1, 4)).toBeFocused();
  await expect(page.getByText(messages.learn.ideas.wouldEmpty)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(progress(page, 9)).toBeVisible();
  await expect(next(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(cell(page, 2, 2)).toHaveAccessibleName(/, crossed out$/);
  await expect(progress(page, 10)).toBeVisible();
  await expect(cell(page, 1, 6)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(next(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(progress(page, 12)).toBeVisible();
  await expect(cell(page, 1, 2)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(progress(page, 13)).toBeVisible();
  await expect(cell(page, 1, 3)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");

  // The finish is the player's own, and counts down the stars left.
  await expect(progress(page, 14)).toBeVisible();
  await expect(page.getByText("4 stars to go", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: messages.board.hint, exact: true }).click();
  await expect(page.getByText(/Put a star there\.$/)).toBeVisible();
  await markWithEnter(cell(page, 2, 6), /, star$/);
  await expect(page.getByText("3 stars to go", { exact: false })).toBeVisible();
  for (const [row, col] of [
    [3, 1],
    [5, 2],
    [6, 4],
  ] as const) {
    await markWithEnter(cell(page, row, col), /, star$/);
  }
  await expect(page.getByText(messages.learn.doneTitle)).toBeVisible();
  // The solved board no longer reacts, so the focus moves on to the way out.
  await expect(page.getByRole("link", { name: messages.learn.play })).toBeFocused();
  await expect(page.getByRole("link", { name: messages.learn.play })).toHaveAttribute("href", "/");
  await page.getByRole("button", { name: messages.learn.again }).click();
  await expect(progress(page, 1)).toBeVisible();
  await expect(cell(page, 1, 1)).toHaveAccessibleName(/, empty, highlighted$/);
  await expect(cell(page, 4, 5)).toHaveAccessibleName(/, empty$/);
});

test("a tap the step doesn't ask for is refused, says why and leaves no mark", async ({ page }) => {
  await page.goto("/learn");
  const grid = page.getByRole("group", { name: messages.board.grid });
  const gridBefore = await settledBox(grid);
  await cell(page, 3, 3).click();
  await expect(page.getByText(messages.learn.refused.read)).toBeVisible();
  await expect(cell(page, 3, 3)).toHaveAccessibleName(/, empty$/);
  // The reason takes room kept for it, so the grid stays where it was.
  expect(await settledBox(grid)).toEqual(gridBefore);
  // Each refusal shakes the cell again, by switching between two names for the shake.
  const shake = async () =>
    (await cell(page, 3, 3).getAttribute("class"))?.match(/animate-shake\S*/)?.[0];
  const firstShake = await shake();
  expect(firstShake).toBeDefined();
  await cell(page, 3, 3).click();
  await expect.poll(shake).not.toBe(firstShake);
  await expect.poll(shake).toBeDefined();
  for (let step = 1; step <= 4; step++) await next(page).click();

  await expect(progress(page, 5)).toBeVisible();
  await cell(page, 3, 3).click();
  await expect(page.getByText("This step is about the cell with the bright ring.")).toBeVisible();
  await expect(cell(page, 3, 3)).toHaveAccessibleName(/, empty$/);
  await cell(page, 1, 1).click();

  // On the drag step a second tap would make a star, which it doesn't ask for.
  await expect(progress(page, 6)).toBeVisible();
  await cell(page, 2, 3).click();
  await cell(page, 2, 3).click();
  await expect(page.getByText(messages.learn.refused.crossOnly)).toBeVisible();
  await expect(cell(page, 2, 3)).toHaveAccessibleName(/, crossed out, highlighted$/);

  // Back puts back the board the previous step began with, and keeps the focus.
  const back = page.getByRole("button", { name: messages.learn.back });
  await back.click();
  await expect(progress(page, 5)).toBeVisible();
  await expect(cell(page, 1, 1)).toHaveAccessibleName(/, empty, highlighted$/);
  await expect(cell(page, 2, 3)).toHaveAccessibleName(/, empty$/);
  await expect(back).toBeFocused();
  for (let step = 4; step >= 1; step--) {
    await page.keyboard.press("Enter");
    await expect(progress(page, step)).toBeVisible();
    await expect(back).toBeFocused();
  }
  await expect(back).toBeDisabled();
});

test("a drag across the highlighted cells crosses out only those", {
  tag: "@cross-browser",
}, async ({ page }) => {
  await page.goto("/learn");
  for (let step = 1; step <= 4; step++) await next(page).click();
  await cell(page, 1, 1).click();
  await expect(progress(page, 6)).toBeVisible();
  const centre = async (row: number, col: number) => {
    const box = await cell(page, row, col).boundingBox();
    if (!box) throw new Error("cell_not_on_screen");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  // A press that slides only over cells without the ring marks nothing, and says why.
  const elsewhere = await centre(3, 1);
  const beside = await centre(3, 2);
  await page.mouse.move(elsewhere.x, elsewhere.y);
  await page.mouse.down();
  await page.mouse.move(beside.x, beside.y, { steps: 4 });
  await page.mouse.up();
  await expect(
    page.getByText("This step is about the 3 cells with the bright ring. Tap one of those."),
  ).toBeVisible();
  await expect(cell(page, 3, 1)).toHaveAccessibleName(/, empty$/);
  await expect(cell(page, 3, 2)).toHaveAccessibleName(/, empty$/);

  const from = await centre(2, 2);
  const to = await centre(2, 6);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  await expect(progress(page, 7)).toBeVisible();
  for (const col of [3, 4, 5]) {
    await expect(cell(page, 2, col)).toHaveAccessibleName(/, crossed out$/);
  }
  await expect(cell(page, 2, 2)).toHaveAccessibleName(/, empty$/);
  await expect(cell(page, 2, 6)).toHaveAccessibleName(/, empty$/);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("the lesson can be gone through with taps", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "phone emulation needs Chromium");
    await page.goto("/learn");
    const gridGroup = page.getByRole("group", { name: messages.board.grid });
    const grid = await settledBox(gridGroup);
    expect(grid?.width ?? 0).toBeLessThanOrEqual(390);
    const panel = await page.getByText(messages.learn.steps.row).boundingBox();
    // The step's text sits above the grid, out from under the thumb.
    expect((panel?.y ?? 0) + (panel?.height ?? 0)).toBeLessThanOrEqual(grid?.y ?? 0);
    // Measured from the page's top, as reaching a control lower down may scroll the page.
    const pageTop = () =>
      gridGroup.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    const gridTop = await pageTop();
    for (let step = 1; step <= 4; step++) await next(page).tap();
    await cell(page, 1, 1).tap();
    for (const col of [3, 4, 5]) await cell(page, 2, col).tap();
    await cell(page, 4, 5).tap();
    await cell(page, 4, 5).tap();
    await cell(page, 1, 4).tap();
    await next(page).tap();
    await cell(page, 1, 6).tap();
    await next(page).tap();
    await cell(page, 1, 2).tap();
    await cell(page, 1, 3).tap();
    await cell(page, 1, 3).tap();
    await expect(progress(page, 14)).toBeVisible();
    // Every step's text gets the same room, so the grid never moves.
    expect(await pageTop()).toBe(gridTop);
  });
});

test.describe("on a phone held sideways", () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test("every step shows all its text, beside a grid that stays put", async ({ page }) => {
    await page.goto("/learn");
    const gridGroup = page.getByRole("group", { name: messages.board.grid });
    await settledBox(gridGroup);
    // Measured from the page's top, as reaching a control lower down may scroll the page.
    const pageTop = () =>
      gridGroup.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    const gridTop = await pageTop();
    const steps: (() => Promise<void>)[] = [
      () => next(page).click(),
      () => next(page).click(),
      () => next(page).click(),
      () => next(page).click(),
      () => cell(page, 1, 1).click(),
      async () => {
        for (const col of [3, 4, 5]) await cell(page, 2, col).click();
      },
      async () => {
        await cell(page, 4, 5).click();
        await cell(page, 4, 5).click();
      },
      () => cell(page, 1, 4).click(),
      () => next(page).click(),
      () => cell(page, 1, 6).click(),
      () => next(page).click(),
      () => cell(page, 1, 2).click(),
      async () => {
        await cell(page, 1, 3).click();
        await cell(page, 1, 3).click();
      },
      () => page.getByRole("button", { name: messages.board.hint, exact: true }).click(),
    ];
    // A long step lengthens the page instead of cutting its text off in a scrolling panel.
    const panel = page.locator("output").first();
    const shownWhole = async () => {
      expect(await panel.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(
        true,
      );
      expect(await pageTop()).toBe(gridTop);
    };
    for (let step = 1; step <= LESSON_STEPS.length; step++) {
      await expect(progress(page, step)).toBeVisible();
      await shownWhole();
      await steps[step - 1]?.();
    }
    await shownWhole();
    await expect(page.getByText(/Put a star there\.$/)).toBeInViewport();
  });
});

test.describe("in a window nearly as tall as it is wide", () => {
  test.use({ viewport: { width: 800, height: 750 } });

  test("the grid and the step fit side by side without scrolling sideways", async ({ page }) => {
    await page.goto("/learn");
    const grid = await settledBox(page.getByRole("group", { name: messages.board.grid }));
    const panel = await page.getByText(messages.learn.steps.row).boundingBox();
    expect(panel?.x ?? 0).toBeGreaterThan((grid?.x ?? 0) + (grid?.width ?? 0));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
});

test("the menu and the site header link to the lesson", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: messages.menu.learn }).click();
  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.getByRole("heading", { name: messages.learn.title })).toBeVisible();
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: messages.learn.link }).click();
  await expect(page).toHaveURL(/\/learn$/);
});

test.describe("in the dark theme", () => {
  test.use({ colorScheme: "dark" });

  test("the lesson is drawn in the dark colours", async ({ page }) => {
    await page.goto("/learn");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(progress(page, 1)).toBeVisible();
  });
});

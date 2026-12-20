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
  await expect(page.getByText(`${stars.length * 2} moves`, { exact: true })).toBeVisible();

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

test("dragging crosses out the cells passed, as one move undo takes back", async ({ page }) => {
  await page.goto("/?size=6&seed=2024");
  await expect(page.getByText("No moves yet")).toBeVisible();
  const centre = async (row: number, col: number) => {
    const box = await cell(page, row, col).boundingBox();
    if (!box) throw new Error("cell_not_on_screen");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const from = await centre(2, 1);
  const via = await centre(2, 3);
  const to = await centre(4, 3);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(via.x, via.y, { steps: 4 });
  // One jump of two cells: the cell skipped between is crossed out too.
  await page.mouse.move(to.x, to.y);
  await page.mouse.up();

  const passed = [cell(page, 2, 1), cell(page, 2, 2), cell(page, 2, 3)];
  const jumped = [cell(page, 3, 3), cell(page, 4, 3)];
  for (const crossed of [...passed, ...jumped]) {
    await expect(crossed).toHaveAccessibleName(/, crossed out$/);
  }
  await expect(cell(page, 2, 4)).toHaveAccessibleName(/, empty$/);
  await expect(page.getByText("1 move", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: messages.board.undo }).click();
  for (const crossed of [...passed, ...jumped]) {
    await expect(crossed).toHaveAccessibleName(/, empty$/);
  }

  // A press taken straight off the board's left edge and let go there ends: moving back over
  // the board paints nothing, nor does a later press that begins off the board.
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 80, from.y, { steps: 4 });
  await page.mouse.up();
  await page.mouse.move(via.x, via.y, { steps: 4 });
  for (const crossed of passed) await expect(crossed).toHaveAccessibleName(/, empty$/);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 80, from.y, { steps: 4 });
  await page.mouse.up();
  await cell(page, 5, 5).press("Enter");
  await page.mouse.down();
  await page.mouse.move(via.x, via.y, { steps: 4 });
  await page.mouse.up();
  for (const crossed of passed) await expect(crossed).toHaveAccessibleName(/, empty$/);
  await expect(cell(page, 5, 5)).toHaveAccessibleName(/, crossed out$/);
  await expect(page.getByText("3 moves", { exact: true })).toBeVisible();

  // A second finger (a pinch) or a cancelled press takes the drag back, as no move.
  const grid = page.getByRole("group", { name: messages.board.grid });
  for (const interrupt of ["secondFinger", "cancel"] as const) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(via.x, via.y, { steps: 4 });
    await expect(cell(page, 2, 2)).toHaveAccessibleName(/, crossed out$/);
    await grid.evaluate(
      (element, { kind, point }) => {
        if (kind === "secondFinger") {
          const init = { bubbles: true, isPrimary: false, pointerId: 99, pointerType: "touch" };
          element.dispatchEvent(new PointerEvent("pointerdown", { ...init, ...point }));
        } else {
          // The mouse's pointer id in Chromium.
          window.dispatchEvent(
            new PointerEvent("pointercancel", { pointerId: 1, isPrimary: true }),
          );
        }
      },
      { kind: interrupt, point: to },
    );
    for (const crossed of passed) await expect(crossed).toHaveAccessibleName(/, empty$/);
    await page.mouse.up();
    await expect(page.getByText("3 moves", { exact: true })).toBeVisible();
  }

  // A touch browser may send the drag's click well after the finger lifts: still not a tap.
  // A click some time later, such as a screen reader's, is a tap again.
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(via.x, via.y, { steps: 4 });
  await page.mouse.up();
  await expect(cell(page, 2, 3)).toHaveAccessibleName(/, crossed out$/);
  const clickLater = (milliseconds: number) =>
    cell(page, 2, 3).evaluate(
      (button, wait) =>
        new Promise<void>((resolve) =>
          setTimeout(() => {
            (button as HTMLButtonElement).click();
            resolve();
          }, wait),
        ),
      milliseconds,
    );
  await clickLater(100);
  await expect(cell(page, 2, 3)).toHaveAccessibleName(/, crossed out$/);
  await clickLater(600);
  await expect(cell(page, 2, 3)).toHaveAccessibleName(/, star$/);
  await page.getByRole("button", { name: messages.board.undo }).click();
  await page.getByRole("button", { name: messages.board.undo }).click();
  for (const crossed of passed) await expect(crossed).toHaveAccessibleName(/, empty$/);

  // A drag that leaves the board and comes back elsewhere crosses only what it passes over
  // the board, not a line across the gap.
  const leftOf = (point: { x: number; y: number }) => ({ x: point.x - 80, y: point.y });
  const back = await centre(5, 1);
  const beside = await centre(5, 2);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(via.x, via.y, { steps: 4 });
  await page.mouse.move(from.x, from.y, { steps: 4 });
  await page.mouse.move(leftOf(from).x, leftOf(from).y, { steps: 4 });
  await page.mouse.move(leftOf(back).x, leftOf(back).y, { steps: 4 });
  await page.mouse.move(back.x, back.y, { steps: 4 });
  await page.mouse.move(beside.x, beside.y, { steps: 4 });
  await page.mouse.up();
  for (const crossed of [...passed, cell(page, 5, 1), cell(page, 5, 2)]) {
    await expect(crossed).toHaveAccessibleName(/, crossed out$/);
  }
  await expect(cell(page, 3, 1)).toHaveAccessibleName(/, empty$/);
  await expect(cell(page, 4, 1)).toHaveAccessibleName(/, empty$/);
  await page.getByRole("button", { name: messages.board.undo }).click();

  // A move made while the press is held (here, from the keyboard) ends the drag and stays.
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.mouse.move(via.x, via.y, { steps: 4 });
  await page.mouse.up();
  await expect(cell(page, 2, 1)).toHaveAccessibleName(/, star$/);
  await expect(cell(page, 2, 2)).toHaveAccessibleName(/, ruled out$/);
  await page.getByRole("button", { name: messages.board.undo }).click();

  // A plain click still cycles the cell it lands on.
  await cell(page, 2, 3).click();
  await expect(cell(page, 2, 3)).toHaveAccessibleName(/, crossed out$/);
});

test("the timer counts only while the page is in front, and the solved board shows it", async ({
  page,
}) => {
  const puzzle = generatePuzzle(6, 2024);
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") });
  await page.goto("/?size=6&seed=2024");
  await page.clock.pauseAt(new Date("2026-01-01T10:00:10Z"));
  const timer = page.getByRole("timer");
  await expect(timer).toHaveText(`${messages.board.time} 0:00`);
  // Reading the board before the first mark is not counted.
  await page.clock.runFor(30_000);
  await expect(timer).toHaveText(/0:00$/);

  await cell(page, 1, 1).click();
  await page.clock.runFor(5000);
  await expect(timer).toHaveText(/0:05$/);

  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.clock.runFor(60_000);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.clock.runFor(2000);
  await expect(timer).toHaveText(/0:07$/);

  const setVisibility = (state: DocumentVisibilityState) =>
    page.evaluate((visibility) => {
      Object.defineProperty(document, "visibilityState", { value: visibility, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, state);
  await setVisibility("hidden");
  await page.clock.runFor(60_000);
  await setVisibility("visible");
  await page.clock.runFor(1000);
  await expect(timer).toHaveText(/0:08$/);

  // A phone may never send focus back: a mark made on the visible page resumes the clock.
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.clock.runFor(60_000);
  await cell(page, 6, 6).click();
  await page.clock.runFor(2000);
  await expect(timer).toHaveText(/0:10$/);

  // Starting over starts the clock over too, from the next mark; undoing it gives the time back.
  await page.getByRole("button", { name: messages.board.restart }).click();
  await expect(timer).toHaveText(/0:00$/);
  await page.getByRole("button", { name: messages.board.undo }).click();
  await expect(timer).toHaveText(/0:10$/);
  await page.getByRole("button", { name: messages.board.restart }).click();
  await expect(timer).toHaveText(/0:00$/);
  const stars = puzzle.solution.flatMap((line, row) =>
    line.flatMap((star, col) => (star ? [[row + 1, col + 1] as const] : [])),
  );
  for (const [row, col] of stars) {
    await page.clock.runFor(10_000);
    await cell(page, row, col).click();
    await cell(page, row, col).click();
  }
  // The clock starts at the first star's mark, so the last five pauses count: 50 seconds.
  // Two marks, then Start over, Undo and Start over again, then the stars.
  const moves = stars.length * 2 + 5;
  await expect(page.getByText(`0:50 · ${moves} moves`, { exact: true })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Solved in 0:50" })).toHaveCount(1);
  await page.clock.runFor(60_000);
  await expect(timer).toHaveText(/0:50$/);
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

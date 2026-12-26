import type { Page } from "@playwright/test";
import messages from "../messages/en.json" with { type: "json" };
import { generatePuzzle } from "../src/game/generator";
import type { Puzzle } from "../src/game/puzzle";
import { titleLevel } from "../src/play/board.helpers";
import { requestedPuzzle } from "../src/play/game.helpers";
import { cell } from "./cells";
import { expect, flushAndClose, test, watchCspViolations } from "./csp";

/** The board's heading: a puzzle that settled near its level is titled with the grade it got. */
function boardTitle(puzzle: Puzzle): string {
  const grid = `${puzzle.size} × ${puzzle.size}`;
  const level = titleLevel(puzzle);
  return level ? `${grid} · ${level[0]?.toUpperCase()}${level.slice(1)}` : grid;
}

/** Checks that the board shows the puzzle the address names, cell by cell. */
async function expectBoardOfAddress(page: Page) {
  const named = requestedPuzzle(new URL(page.url()).search);
  if (!named) throw new Error("address_names_no_puzzle");
  const puzzle = generatePuzzle(named.size, named.seed, named.level);
  await expect(page.getByRole("heading", { name: boardTitle(puzzle), exact: true })).toBeVisible();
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

  // Medium is the level until the player picks another.
  await expect(page).toHaveURL(/\?size=6&level=medium&seed=\d+$/);
  await expectBoardOfAddress(page);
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
  // A board from a link made before levels gets the menu's level for the next puzzle.
  await expect(page).toHaveURL(/\?size=6&level=medium&seed=\d+$/);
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

/** The middle of a cell on screen, for pointer input. */
async function centre(page: Page, row: number, col: number) {
  const box = await cell(page, row, col).boundingBox();
  if (!box) throw new Error("cell_not_on_screen");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test("dragging crosses out the cells passed, as one move undo takes back", {
  tag: "@cross-browser",
}, async ({ page }) => {
  await page.goto("/?size=6&seed=2024");
  await expect(page.getByText("No moves yet")).toBeVisible();
  // Each browser numbers the mouse pointer its own way; a cancel must name the one pressed.
  await page.evaluate(() =>
    window.addEventListener(
      "pointerdown",
      (event) => {
        if (event.isPrimary) document.body.dataset.pointer = String(event.pointerId);
      },
      true,
    ),
  );
  const from = await centre(page, 2, 1);
  const via = await centre(page, 2, 3);
  const to = await centre(page, 4, 3);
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
          const pointerId = Number(document.body.dataset.pointer);
          window.dispatchEvent(new PointerEvent("pointercancel", { pointerId, isPrimary: true }));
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
  // Each click is timed from the drag's own pointerup, in the page, so a slow runner can't
  // stretch the gap.
  const clickAfterRelease = (milliseconds: number) =>
    cell(page, 2, 3).evaluateHandle((button, wait) => {
      const clicked = new Promise<void>((resolve) => {
        const later = () =>
          setTimeout(() => {
            (button as HTMLButtonElement).click();
            resolve();
          }, wait);
        window.addEventListener("pointerup", later, { once: true, capture: true });
      });
      return { clicked };
    }, milliseconds);
  const dragAndClick = async (milliseconds: number) => {
    const late = await clickAfterRelease(milliseconds);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(via.x, via.y, { steps: 4 });
    await page.mouse.up();
    await late.evaluate(({ clicked }) => clicked);
  };
  await dragAndClick(100);
  await expect(cell(page, 2, 3)).toHaveAccessibleName(/, crossed out$/);
  await page.getByRole("button", { name: messages.board.undo }).click();
  for (const crossed of passed) await expect(crossed).toHaveAccessibleName(/, empty$/);
  await dragAndClick(600);
  await expect(cell(page, 2, 3)).toHaveAccessibleName(/, star$/);
  await page.getByRole("button", { name: messages.board.undo }).click();
  await page.getByRole("button", { name: messages.board.undo }).click();
  for (const crossed of passed) await expect(crossed).toHaveAccessibleName(/, empty$/);

  // A drag that leaves the board and comes back elsewhere crosses only what it passes over
  // the board, not a line across the gap.
  const leftOf = (point: { x: number; y: number }) => ({ x: point.x - 80, y: point.y });
  const back = await centre(page, 5, 1);
  const beside = await centre(page, 5, 2);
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

test.describe("with motion reduced, so no cross is caught mid-animation", () => {
  test.use({ reducedMotion: "reduce" });

  test("a cross a star rules out looks just like the player's own", {
    tag: "@cross-browser",
  }, async ({ page, browser, browserName, cspViolations }) => {
    await page.goto("/?size=6&seed=2024");
    const own = cell(page, 6, 6);
    await own.click();
    await cell(page, 1, 1).click();
    await cell(page, 1, 1).click();
    const ruledOut = cell(page, 1, 2);
    await expect(own).toHaveAccessibleName(/, crossed out$/);
    await expect(ruledOut).toHaveAccessibleName(/, ruled out$/);
    const look = (button: typeof own) =>
      button.locator("svg").evaluate(async (mark) => {
        // Reduced motion still runs each animation, for a moment, to its last frame.
        await Promise.all(mark.getAnimations().map((animation) => animation.finished));
        const style = getComputedStyle(mark);
        const box = mark.getBoundingClientRect();
        return {
          color: style.color,
          filter: style.filter,
          opacity: style.opacity,
          strokeWidth: style.strokeWidth,
          width: box.width,
          height: box.height,
        };
      });
    const { width, height, ...ownStyle } = await look(own);
    const { width: ruledWidth, height: ruledHeight, ...ruledStyle } = await look(ruledOut);
    expect(ruledStyle).toEqual(ownStyle);
    expect(width).toBeGreaterThan(0);
    // Cells differ by a border pixel where regions meet, and the mark is a share of the cell.
    expect(Math.abs(ruledWidth - width)).toBeLessThanOrEqual(1);
    expect(Math.abs(ruledHeight - height)).toBeLessThanOrEqual(1);

    // So do a cross a drag made, and a cross under the pointer.
    const dragFrom = await centre(page, 6, 2);
    const dragTo = await centre(page, 6, 4);
    await page.mouse.move(dragFrom.x, dragFrom.y);
    await page.mouse.down();
    await page.mouse.move(dragTo.x, dragTo.y, { steps: 4 });
    await page.mouse.up();
    const dragged = cell(page, 6, 3);
    await expect(dragged).toHaveAccessibleName(/, crossed out$/);
    const { width: _draggedWidth, height: _draggedHeight, ...draggedStyle } = await look(dragged);
    expect(draggedStyle).toEqual(ownStyle);
    await own.hover();
    const { width: _hoveredWidth, height: _hoveredHeight, ...hoveredStyle } = await look(own);
    expect(hoveredStyle).toEqual(ownStyle);

    // And a cross tapped on a phone, where cells are smaller. Phone emulation is Chromium's.
    if (browserName !== "chromium") return;
    const phone = await browser.newContext({
      baseURL: new URL(page.url()).origin,
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    await watchCspViolations(phone, cspViolations);
    const tab = await phone.newPage();
    await tab.goto("/?size=6&seed=2024");
    await cell(tab, 6, 6).tap();
    await expect(cell(tab, 6, 6)).toHaveAccessibleName(/, crossed out$/);
    const { width: _phoneWidth, height: _phoneHeight, ...phoneStyle } = await look(cell(tab, 6, 6));
    expect(phoneStyle).toEqual(ownStyle);
    await flushAndClose(phone);
  });
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  // Touch input is sent through Chromium's DevTools protocol, which only Chromium has.
  test("a finger dragged across cells crosses them out as one move", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "touch drag needs Chromium's DevTools protocol");
    await page.goto("/?size=6&seed=2024");
    await expect(page.getByText("No moves yet")).toBeVisible();
    const from = await centre(page, 2, 1);
    const to = await centre(page, 2, 4);
    const session = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[],
    ) => session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    await touch("touchStart", [from]);
    for (let step = 1; step <= 6; step++) {
      const share = step / 6;
      await touch("touchMove", [{ x: from.x + (to.x - from.x) * share, y: from.y }]);
    }
    await touch("touchEnd", []);
    for (let col = 1; col <= 4; col++) {
      await expect(cell(page, 2, col)).toHaveAccessibleName(/, crossed out$/);
    }
    await expect(cell(page, 2, 5)).toHaveAccessibleName(/, empty$/);
    await expect(page.getByText("1 move", { exact: true })).toBeVisible();
  });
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
  await expect(page).toHaveURL(/\?size=6&level=medium&seed=\d+$/);
  await expect(page).not.toHaveURL(/seed=2024$/);
  await expectBoardOfAddress(page);
  await page.goBack();
  await expect(page).toHaveURL(/\?size=6&seed=2024$/);
  await expectBoardOfAddress(page);
});

test("a level can be chosen in the menu, and is kept for the next visit", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const level = (name: string) => page.getByRole("radio", { name });
  const levels = page.getByRole("group", { name: messages.menu.level });
  // A radio clicked before the page hydrates checks itself but tells the game nothing.
  await expect(levels).toHaveAttribute("data-hydrated");
  await expect(level("Medium")).toBeChecked();
  await level("Hard").check();
  await expect(level("Hard")).toBeChecked();
  await page.getByRole("button", { name: messages.menu.larger }).click();
  await page.getByRole("button", { name: messages.menu.start }).click();
  await expect(page).toHaveURL(/\?size=6&level=hard&seed=\d+$/);
  await expectBoardOfAddress(page);
  const address = page.url();
  await page.reload();
  await expect(page).toHaveURL(address);
  await expectBoardOfAddress(page);

  // Arrow keys move between the levels, as in any radio group.
  await page.getByRole("button", { name: messages.board.back }).click();
  await level("Hard").focus();
  await page.keyboard.press("ArrowLeft");
  await expect(level("Medium")).toBeChecked();
  await expect(level("Medium")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(level("Easy")).toBeChecked();

  // A new visit remembers the choice.
  const later = await context.newPage();
  await later.goto("/");
  await expect(later.getByRole("radio", { name: "Easy" })).toBeChecked();
  await flushAndClose(later);

  // At 4 × 4 only Easy is made, whatever was chosen; the choice comes back at 6 × 6.
  await level("Hard").check();
  await page.getByRole("button", { name: messages.menu.smaller }).click();
  await page.getByRole("button", { name: messages.menu.smaller }).click();
  await expect(page.getByText("4 × 4")).toBeVisible();
  await expect(level("Easy")).toBeChecked();
  await expect(level("Medium")).toBeDisabled();
  await expect(level("Hard")).toBeDisabled();
  // Playwright's own description lookup misses it, so the link to the note is checked as is.
  const note = page.getByText("Hard starts at 5 × 5, so this is Easy.");
  await expect(note).toBeVisible();
  await expect(levels).toHaveAttribute("aria-describedby", (await note.getAttribute("id")) ?? "");
  await page.getByRole("button", { name: messages.menu.start }).click();
  await expect(page).toHaveURL(/\?size=4&level=easy&seed=\d+$/);
  await page.getByRole("button", { name: messages.board.back }).click();
  await page.getByRole("button", { name: messages.menu.larger }).click();
  await page.getByRole("button", { name: messages.menu.larger }).click();
  await expect(level("Hard")).toBeChecked();

  // From 12 × 12 up there are no levels.
  for (let size = 6; size < 12; size++) {
    await page.getByRole("button", { name: messages.menu.larger }).click();
  }
  await expect(page.getByText("12 × 12")).toBeVisible();
  await expect(page.getByText(messages.menu.noLevels)).toBeVisible();
  for (const name of ["Easy", "Medium", "Hard"]) await expect(level(name)).toBeDisabled();

  // A link with another level opens it, but leaves the player's own choice alone.
  await page.goto("/?size=6&level=easy&seed=5");
  await expectBoardOfAddress(page);
  await page.getByRole("button", { name: messages.board.back }).click();
  await expect(level("Hard")).toBeChecked();

  // Choosing the level a size moved the choice to, already checked, makes it the choice.
  await page.getByRole("button", { name: messages.menu.smaller }).click();
  await page.getByRole("button", { name: messages.menu.smaller }).click();
  await level("Easy").click();
  await page.getByRole("button", { name: messages.menu.larger }).click();
  await page.getByRole("button", { name: messages.menu.larger }).click();
  await expect(level("Easy")).toBeChecked();
});

test("the theme can be switched to dark", { tag: "@cross-browser" }, async ({ page }) => {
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

test("every page sends a content security policy", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toContain("object-src 'none'");
  expect(response?.headers()["permissions-policy"]).toContain("camera=()");
  expect(response?.headers()["cross-origin-opener-policy"]).toBe("same-origin");
});

test("the first Tab shows a link that skips to the page's content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: messages.site.skipToContent });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("at a large browser font on a phone, the start page and a board never scroll sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.enable");
  await cdp.send("Page.setFontSizes", { fontSizes: { standard: 40, fixed: 32 } });
  const sideways = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

  await page.goto("/");
  await expect(page.getByRole("button", { name: messages.menu.start })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(
    "40px",
  );
  expect(await sideways()).toBe(0);
  const titleLines = await page
    .getByRole("heading", { name: messages.menu.title })
    .locator("span")
    .evaluate((title) => {
      const lineHeight = Number.parseFloat(getComputedStyle(title).lineHeight);
      return Math.round(title.getBoundingClientRect().height / lineHeight);
    });
  expect(titleLines).toBe(1);

  await page.goto("/?size=6&seed=2024");
  await page.getByRole("button", { name: messages.board.hint }).click();
  await expect(page.getByRole("status").filter({ hasText: /\w/ })).toBeVisible();
  expect(await sideways()).toBe(0);
});

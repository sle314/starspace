import { expect, type Locator, type Page } from "@playwright/test";
import messages from "../messages/en.json" with { type: "json" };

type CellState = keyof typeof messages.board.state;
/** What a cell's name adds after its state: the hint's ring, or a lesson step pointing at it. */
type CellMark = "hinted" | "highlighted";

const { cell: cellText, cellHinted, cellHighlighted, state: stateText } = messages.board;
const MARK_TEXT: Record<CellMark, string> = {
  hinted: cellHinted.slice(cellText.length),
  highlighted: cellHighlighted.slice(cellText.length),
};

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The start of a cell's name, up to its region, with `row` and `col` as regex sources. */
const namePrefix = (row: string, col: string) =>
  literal(cellText.slice(0, cellText.indexOf("{region}")))
    .replace(literal("{row}"), row)
    .replace(literal("{col}"), col);

/** A cell of the board, by its row and column counted from 1, as its name reads them. */
export const cell = (page: Page, row: number, col: number) =>
  page.getByRole("button", { name: new RegExp(`^${namePrefix(String(row), String(col))}`) });

/** Every cell of the board. */
export const allCells = (page: Page) =>
  page.getByRole("button", { name: new RegExp(`^${namePrefix("\\d+", "\\d+")}`) });

/** The end of a cell's name in `state`, and with `mark` when it has one. */
export const cellState = (state: CellState, mark?: CellMark) =>
  new RegExp(`, ${literal(stateText[state])}${mark ? literal(MARK_TEXT[mark]) : ""}$`);

export async function expectCell(target: Locator, state: CellState, mark?: CellMark) {
  await expect(target).toHaveAccessibleName(cellState(state, mark));
}

export interface Point {
  x: number;
  y: number;
}

/** The middle of a cell on screen, for pointer input. */
export async function centre(page: Page, row: number, col: number): Promise<Point> {
  const box = await cell(page, row, col).boundingBox();
  if (!box) throw new Error("cell_not_on_screen");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Presses the mouse at `from`, slides it through each of `through` in small steps, and lets go. */
export async function drag(page: Page, from: Point, ...through: Point[]) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (const point of through) await page.mouse.move(point.x, point.y, { steps: 4 });
  await page.mouse.up();
}

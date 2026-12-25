import type { Page } from "@playwright/test";

/** A cell of the board, by its row and column counted from 1, as its name reads them. */
export const cell = (page: Page, row: number, col: number) =>
  page.getByRole("button", { name: new RegExp(`^Row ${row}, column ${col}, `) });

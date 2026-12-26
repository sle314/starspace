import type { Grade, Level } from "@/game/levels";

/** A row and column, counted from 0. */
export type Position = readonly [row: number, col: number];

export interface Puzzle {
  size: number;
  /** The seed it was generated from, so the same puzzle can be made again. */
  seed: number;
  /** The region of every cell, numbered 0 to size - 1. */
  regions: number[][];
  /** True where the one solution has a star. */
  solution: boolean[][];
  /** The level it was made for; none for a puzzle made the way it was before levels. */
  level?: Level;
  /** How hard reasoning finds it, made with a level: below or above `level` when the search
   * ran out of budget and settled for the closest grade it made. */
  grade?: Grade;
}

/** What makes a puzzle again: its size, seed and level. */
export interface PuzzleName {
  size: number;
  seed: number;
  /** Null for a puzzle made as before levels. */
  level: Level | null;
}

export const MIN_SIZE = 4;
export const MAX_SIZE = 16;

export function makeGrid<T>(size: number, fill: T): T[][] {
  return Array.from({ length: size }, () => Array<T>(size).fill(fill));
}

/** Reads a cell of a grid the caller knows is size × size. */
export function at<T>(grid: readonly (readonly T[])[], row: number, col: number): T {
  return (grid[row] as readonly T[])[col] as T;
}

/** Writes a cell of a grid the caller knows is size × size. */
export function setAt<T>(grid: T[][], row: number, col: number, value: T): void {
  (grid[row] as T[])[col] = value;
}

export function samePosition(a: Position, b: Position): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

export function touches(a: Position, b: Position): boolean {
  return Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1;
}

export function inGrid(size: number, row: number, col: number): boolean {
  return row >= 0 && row < size && col >= 0 && col < size;
}

/** Every cell of a size × size grid, row by row. */
export function positions(size: number): Position[] {
  return Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size] as const);
}

const SIDES = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

const AROUND = [-1, 0, 1].flatMap((dr) =>
  [-1, 0, 1].flatMap((dc) => (dr || dc ? [[dr, dc] as const] : [])),
);

function offsetsFrom(
  [row, col]: Position,
  size: number,
  offsets: readonly (readonly [number, number])[],
): Position[] {
  return offsets
    .map(([dr, dc]) => [row + dr, col + dc] as const)
    .filter(([r, c]) => inGrid(size, r, c));
}

/** The cells sharing a side with `cell`: above, below, left, right. */
export function sides(cell: Position, size: number): Position[] {
  return offsetsFrom(cell, size, SIDES);
}

/** The up to eight cells touching `cell`, diagonals included. */
export function neighbours(cell: Position, size: number): Position[] {
  return offsetsFrom(cell, size, AROUND);
}

export function regionCells(regions: number[][], region: number): Position[] {
  return positions(regions.length).filter(([row, col]) => at(regions, row, col) === region);
}

/** The ids of a cell's row, column and region: rows are 0…size-1, then columns, then regions. */
export function unitsOf(regions: number[][], [row, col]: Position): [number, number, number] {
  const size = regions.length;
  return [row, size + col, 2 * size + at(regions, row, col)];
}

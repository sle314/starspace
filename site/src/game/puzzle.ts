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

export function touches(a: Position, b: Position): boolean {
  return Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1;
}

export function inGrid(size: number, row: number, col: number): boolean {
  return row >= 0 && row < size && col >= 0 && col < size;
}

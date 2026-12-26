import { describe, expect, it } from "vitest";
import { crossCells, newBoard, restart, tapCell, undo } from "@/game/board";
import { SMALL_REGIONS, SMALL_STARS } from "@/game/puzzle.fixture";

describe("board", () => {
  it("cycles a cell through cross, star and empty, and a ruled-out one to a star", () => {
    let board = newBoard(5);
    board = tapCell(board, SMALL_REGIONS, 0, 0);
    expect(board.grid[0]?.[0]).toBe("cross");
    board = tapCell(board, SMALL_REGIONS, 0, 0);
    expect(board.grid[0]?.[0]).toBe("star");
    expect(board.grid[0]?.[1]).toBe("auto-cross");
    board = tapCell(board, SMALL_REGIONS, 0, 0);
    expect(board.grid[0]?.[0]).toBe("empty");
    expect(board.grid[0]?.[1]).toBe("empty");
    expect(board.moves).toBe(3);
    // A ruled-out cell looks crossed, so a tap there puts a star straight on it.
    board = tapCell(tapCell(board, SMALL_REGIONS, 0, 0), SMALL_REGIONS, 0, 0);
    board = tapCell(board, SMALL_REGIONS, 0, 1);
    expect(board.grid[0]?.[1]).toBe("star");
    expect(board.conflicts[0]?.[1]).toBe(true);
  });

  it("undoes a star in one step, apart from a cross made before another move", () => {
    let board = tapCell(newBoard(5), SMALL_REGIONS, 2, 2);
    board = tapCell(board, SMALL_REGIONS, 2, 2);
    board = undo(board, SMALL_REGIONS);
    expect(board.grid.flat().every((state) => state === "empty")).toBe(true);

    board = tapCell(board, SMALL_REGIONS, 0, 0);
    board = tapCell(board, SMALL_REGIONS, 4, 4);
    board = tapCell(board, SMALL_REGIONS, 0, 0);
    expect(board.grid[0]?.[0]).toBe("star");
    board = undo(board, SMALL_REGIONS);
    expect(board.grid[0]?.[0]).toBe("cross");
    expect(board.grid[4]?.[4]).toBe("cross");
    board = undo(board, SMALL_REGIONS);
    expect(board.grid[0]?.[0]).toBe("cross");
    expect(board.grid[4]?.[4]).toBe("empty");
  });

  it("crosses out the empty cells of many as one move that undo takes back", () => {
    let board = tapCell(newBoard(5), SMALL_REGIONS, 2, 2);
    board = crossCells(board, SMALL_REGIONS, [
      [0, 0],
      [0, 1],
      [0, 2],
    ]);
    expect(board.grid[0]?.slice(0, 3)).toEqual(["cross", "cross", "cross"]);
    expect(board.moves).toBe(2);
    board = undo(board, SMALL_REGIONS);
    expect(board.grid[0]?.slice(0, 3)).toEqual(["empty", "empty", "empty"]);
    expect(board.grid[2]?.[2]).toBe("cross");

    // Stars, crosses and ruled-out cells stay as they are.
    board = tapCell(newBoard(5), SMALL_REGIONS, 0, 0);
    board = tapCell(board, SMALL_REGIONS, 0, 0);
    board = tapCell(board, SMALL_REGIONS, 4, 4);
    expect(crossCells(board, SMALL_REGIONS, [[4, 4]])).toBe(board);
    board = crossCells(board, SMALL_REGIONS, [
      [0, 0],
      [0, 1],
      [4, 4],
      [3, 3],
    ]);
    expect(board.grid[0]?.[0]).toBe("star");
    expect(board.grid[3]?.[3]).toBe("cross");
    // Still ruled out by the star, so it clears with it rather than staying crossed.
    expect(board.grid[0]?.[1]).toBe("auto-cross");
    board = tapCell(board, SMALL_REGIONS, 0, 0);
    expect(board.grid[0]?.[1]).toBe("empty");
  });

  it("starts over as one move that undo takes back", () => {
    const empty = newBoard(5);
    expect(restart(empty)).toBe(empty);
    let board = tapCell(empty, SMALL_REGIONS, 0, 0);
    board = tapCell(board, SMALL_REGIONS, 0, 0);
    board = tapCell(board, SMALL_REGIONS, 4, 4);
    const marked = board.grid;
    board = restart(board);
    expect(board.grid.flat().every((state) => state === "empty")).toBe(true);
    expect(board.moves).toBe(4);
    board = undo(board, SMALL_REGIONS);
    expect(board.grid).toEqual(marked);
  });

  it("marks conflicts and detects the solved state", () => {
    let board = newBoard(5);
    for (const [row, col] of SMALL_STARS) {
      board = tapCell(tapCell(board, SMALL_REGIONS, row, col), SMALL_REGIONS, row, col);
    }
    expect(board.solved).toBe(true);
    expect(board.conflicts.flat().some(Boolean)).toBe(false);
    expect(tapCell(board, SMALL_REGIONS, 0, 0)).toBe(board);
    expect(undo(board, SMALL_REGIONS)).toBe(board);
    expect(restart(board)).toBe(board);
  });
});

import type { Hint } from "@/game/hints";
import type { Position } from "@/game/puzzle";
import { LESSON_PUZZLE } from "@/learn/lesson-puzzle";

export type LessonPart = "rules" | "controls" | "techniques" | "finish";

/** A sentence under `learn.steps` in messages/en.json. */
export type LessonMessage =
  | "row"
  | "column"
  | "region"
  | "touch"
  | "cross"
  | "drag"
  | "star"
  | "same"
  | "finish";

/** The idea behind a kind of step, under `learn.ideas`, said the first time it comes up. */
export type LessonIdea = "wouldEmpty" | "regionInLine" | "lastCell";

interface StepBase {
  id: string;
  part: LessonPart;
  /** The cells the step points at; for a step the player does, the cells to mark. */
  highlight: readonly Position[];
}

/** One step of the lesson. `read` waits for Next; `mark` waits for the player to cross out or
 * star the highlighted cells; `hint` is the step the hint engine gives on the board, done by
 * the player; `watch` crosses out, on Next, cells the same reasoning as before rules out;
 * `play` leaves the player to finish the puzzle. */
export type LessonStep =
  | (StepBase & {
      kind: "read";
      message: LessonMessage;
      /** A cell the highlighted ones are told in relation to, drawn with the hint's ring. */
      spot: Position | null;
    })
  | (StepBase & { kind: "mark"; mark: "cross" | "star"; message: LessonMessage })
  | (StepBase & { kind: "hint"; hint: Hint; idea: LessonIdea | null })
  | (StepBase & { kind: "watch"; message: LessonMessage })
  | (StepBase & { kind: "play"; message: LessonMessage });

const SIZE = LESSON_PUZZLE.size;
const span = Array.from({ length: SIZE }, (_, index) => index);
const rowCells = (row: number): Position[] => span.map((col) => [row, col]);
const columnCells = (col: number): Position[] => span.map((row) => [row, col]);
const regionCells = (region: number): Position[] =>
  span.flatMap((row) =>
    span.flatMap((col): Position[] =>
      LESSON_PUZZLE.regions[row]?.[col] === region ? [[row, col]] : [],
    ),
  );
const around = ([row, col]: Position): Position[] =>
  [-1, 0, 1].flatMap((dr) =>
    [-1, 0, 1].flatMap((dc): Position[] => (dr || dc ? [[row + dr, col + dc]] : [])),
  );

const hintStep = (id: string, hint: Hint, idea: LessonIdea | null): LessonStep => ({
  id,
  part: "techniques",
  kind: "hint",
  highlight: [[hint.row, hint.col]],
  hint,
  idea,
});

/** The rules on a blank board, then the controls on cells the first hints mark, then the
 * techniques as the hint engine gives them, then the rest left to the player. A unit test
 * replays them against the hint engine. */
export const LESSON_STEPS: readonly LessonStep[] = [
  { id: "row", part: "rules", kind: "read", highlight: rowCells(0), message: "row", spot: null },
  {
    id: "column",
    part: "rules",
    kind: "read",
    highlight: columnCells(0),
    message: "column",
    spot: null,
  },
  {
    id: "region",
    part: "rules",
    kind: "read",
    highlight: regionCells(5),
    message: "region",
    spot: null,
  },
  {
    id: "touch",
    part: "rules",
    kind: "read",
    highlight: around([3, 4]),
    message: "touch",
    spot: [3, 4],
  },
  {
    id: "cross",
    part: "controls",
    kind: "mark",
    mark: "cross",
    highlight: [[0, 0]],
    message: "cross",
  },
  {
    id: "drag",
    part: "controls",
    kind: "mark",
    mark: "cross",
    highlight: [
      [1, 2],
      [1, 3],
      [1, 4],
    ],
    message: "drag",
  },
  {
    id: "star",
    part: "controls",
    kind: "mark",
    mark: "star",
    highlight: [[3, 4]],
    message: "star",
  },
  hintStep(
    "would-empty",
    {
      row: 0,
      col: 3,
      action: "cross",
      kind: "wouldEmptyColumn",
      values: { row: 1, col: 4, blockedCol: 6 },
    },
    "wouldEmpty",
  ),
  { id: "same-1", part: "techniques", kind: "watch", highlight: [[1, 1]], message: "same" },
  hintStep(
    "region-in-line",
    {
      row: 0,
      col: 5,
      action: "cross",
      kind: "wouldEmptyRegion",
      values: { row: 1, col: 6, blockedRegion: 3 },
    },
    "regionInLine",
  ),
  {
    id: "same-2",
    part: "techniques",
    kind: "watch",
    highlight: [
      [1, 0],
      [2, 1],
      [2, 2],
      [4, 0],
      [4, 2],
      [5, 0],
      [5, 1],
      [5, 2],
    ],
    message: "same",
  },
  hintStep(
    "would-empty-row",
    {
      row: 0,
      col: 1,
      action: "cross",
      kind: "wouldEmptyRow",
      values: { row: 1, col: 2, blockedRow: 5 },
    },
    null,
  ),
  hintStep(
    "last-cell",
    { row: 0, col: 2, action: "star", kind: "onlyCellInRow", values: { row: 1, col: 3 } },
    "lastCell",
  ),
  { id: "finish", part: "finish", kind: "play", highlight: [], message: "finish" },
];

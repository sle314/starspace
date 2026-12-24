import { Star, X } from "lucide-react";
import type { KeyboardEventHandler, PointerEventHandler, ReactNode, Ref } from "react";
import type { CellState } from "@/game/rules";
import type { Edges, GridCorner } from "@/play/board.helpers";
import { cn } from "@/shared/utils";

const COLUMNS: Record<number, string> = {
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
  7: "grid-cols-7",
  8: "grid-cols-8",
  9: "grid-cols-9",
  10: "grid-cols-10",
  11: "grid-cols-11",
  12: "grid-cols-12",
  13: "grid-cols-13",
  14: "grid-cols-14",
  15: "grid-cols-15",
  16: "grid-cols-16",
};

export function GridFrame({
  size,
  solved,
  label,
  onPointerDown,
  onPointerMove,
  children,
}: {
  size: number;
  solved: boolean;
  label: string;
  onPointerDown: PointerEventHandler<HTMLElement>;
  onPointerMove: PointerEventHandler<HTMLElement>;
  children: ReactNode;
}) {
  return (
    // A finger dragging over the board crosses out cells instead of scrolling; two fingers
    // still zoom, as small cells on a phone need it.
    <fieldset
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      className={cn(
        "m-0 grid touch-pinch-zoom select-none w-full min-w-0 border-0 p-0 overflow-hidden rounded-xl shadow-lg ring-2 ring-grid-line transition-opacity duration-300 animate-in fade-in zoom-in-95 motion-reduce:animate-none",
        COLUMNS[size],
        solved && "opacity-85",
      )}
    >
      {children}
    </fieldset>
  );
}

// Literal class names, so Tailwind finds them; one per region colour in globals.css.
const REGIONS = [
  "bg-region-0",
  "bg-region-1",
  "bg-region-2",
  "bg-region-3",
  "bg-region-4",
  "bg-region-5",
  "bg-region-6",
  "bg-region-7",
  "bg-region-8",
  "bg-region-9",
  "bg-region-10",
  "bg-region-11",
  "bg-region-12",
  "bg-region-13",
  "bg-region-14",
  "bg-region-15",
];

// A line inside a region is drawn once, by the cell above or to the left (1px); between regions
// both neighbours draw theirs (2px), so regions stand apart at any pixel density.
const EDGES = {
  top: ["border-t-0", "border-t"],
  right: ["border-r", "border-r"],
  bottom: ["border-b", "border-b"],
  left: ["border-l-0", "border-l"],
} as const;
const EDGE_COLOURS = {
  top: ["border-t-grid-line/20", "border-t-grid-line"],
  right: ["border-r-grid-line/20", "border-r-grid-line"],
  bottom: ["border-b-grid-line/20", "border-b-grid-line"],
  left: ["border-l-grid-line/20", "border-l-grid-line"],
} as const;

// Around a highlighted group the line is a thick white one, in place of the dark lines; inside
// the group, lines keep their width but turn faintly white.
const HIGHLIGHT_EDGES = {
  top: ["border-t-white/40", "border-t-[3px] border-t-white"],
  right: ["border-r-white/40", "border-r-[3px] border-r-white"],
  bottom: ["border-b-white/40", "border-b-[3px] border-b-white"],
  left: ["border-l-white/40", "border-l-[3px] border-l-white"],
} as const;

function highlightClasses(edges: Edges, outer: Edges): string[] {
  return (Object.keys(EDGES) as (keyof Edges)[]).flatMap((side) =>
    outer[side]
      ? [HIGHLIGHT_EDGES[side][1]]
      : [EDGES[side][edges[side] ? 1 : 0], HIGHLIGHT_EDGES[side][0]],
  );
}

function edgeClasses(edges: Edges): string[] {
  return (Object.keys(EDGES) as (keyof Edges)[]).flatMap((side) => {
    const index = edges[side] ? 1 : 0;
    return [EDGES[side][index], EDGE_COLOURS[side][index]];
  });
}

// A corner cell is rounded like the grid, so its focus outline follows the grid's corner.
const CORNERS: Record<GridCorner, string> = {
  "top-left": "rounded-tl-xl focus-visible:rounded-tl-xl",
  "top-right": "rounded-tr-xl focus-visible:rounded-tr-xl",
  "bottom-left": "rounded-bl-xl focus-visible:rounded-bl-xl",
  "bottom-right": "rounded-br-xl focus-visible:rounded-br-xl",
};

// Two names for one shake: a new animation name restarts it, so a repeated refusal shakes too.
const SHAKES = ["animate-shake", "animate-shake-again"] as const;

export function CellButton({
  region,
  edges,
  corner,
  hinted,
  highlight,
  refused,
  solved,
  label,
  tabIndex,
  ref,
  onClick,
  onKeyDown,
  children,
}: {
  region: number;
  edges: Edges;
  corner: GridCorner | null;
  hinted: boolean;
  /** In a region the shown hint names, or a lesson step points at: the sides facing out of the
   * group, which get a thick white line so the group stands out; null when not highlighted. */
  highlight: Edges | null;
  /** The key of a tap a lesson step didn't allow here: the cell shakes, and again for each new
   * key. */
  refused: number | null;
  solved: boolean;
  label: string;
  tabIndex: 0 | -1;
  ref: Ref<HTMLButtonElement>;
  onClick: () => void;
  onKeyDown: KeyboardEventHandler<HTMLButtonElement>;
  children: ReactNode;
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-disabled={solved}
      tabIndex={tabIndex}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={cn(
        // The grid clips its cells to its rounded corners, so the focus outline is drawn inside.
        // Forced colours draw every ring as an outline, so focus takes a double one of its own.
        "relative flex aspect-square items-center justify-center transition-transform focus-visible:z-10 focus-visible:rounded-none focus-visible:-outline-offset-2 forced-colors:focus-visible:-outline-offset-[5px] forced-colors:focus-visible:outline-[5px] forced-colors:focus-visible:outline-[CanvasText] forced-colors:focus-visible:outline-double",
        REGIONS[region % REGIONS.length],
        highlight ? highlightClasses(edges, highlight) : edgeClasses(edges),
        corner && CORNERS[corner],
        !solved && "motion-safe:active:scale-95",
        // A faint white wash over the region's colour, under the marks; forced colours repaint
        // the borders alike and drop the wash, so an outline marks the group there.
        highlight &&
          "bg-[linear-gradient(oklch(1_0_0/0.15),oklch(1_0_0/0.15))] forced-colors:outline-2 forced-colors:-outline-offset-4 forced-colors:outline-[Highlight] forced-colors:outline-solid",
        refused !== null && [SHAKES[refused % SHAKES.length], "motion-reduce:animate-none"],
        // Forced colours drop the shadow too: a dashed square inside the cell marks it there,
        // clear of the region's outline at the edge.
        hinted &&
          "after:pointer-events-none after:absolute after:inset-0 after:animate-pulse after:shadow-[inset_0_0_0_2px_var(--star)] motion-reduce:after:animate-none forced-colors:after:inset-2 forced-colors:after:border-[3px] forced-colors:after:border-dashed forced-colors:after:border-[CanvasText]",
      )}
    >
      {children}
    </button>
  );
}

export function CellMark({
  state,
  conflict,
  solved,
}: {
  state: CellState;
  conflict: boolean;
  solved: boolean;
}) {
  if (state === "star") {
    return (
      <Star
        aria-hidden="true"
        className={cn(
          "size-2/3 stroke-[1.5] text-star-outline drop-shadow-md transition-transform duration-150 animate-in zoom-in-50 spin-in-45 motion-reduce:animate-none",
          conflict ? "fill-star-conflict animate-shake" : "fill-star",
          solved && "scale-110",
        )}
      />
    );
  }
  if (state === "empty") return null;
  // A cross ruled out by a star looks like one the player drew; only its label tells them apart.
  return (
    <X
      aria-hidden="true"
      strokeWidth={3}
      className="size-[45%] text-cross drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)] animate-in fade-in zoom-in-75 duration-100 motion-reduce:animate-none forced-colors:text-[CanvasText] forced-colors:drop-shadow-none"
    />
  );
}

import { Lightbulb, LoaderCircle, Star, Timer, X } from "lucide-react";
import type { KeyboardEventHandler, PointerEventHandler, ReactNode, Ref } from "react";
import type { CellState } from "@/game/rules";
import type { Edges, GridCorner } from "@/play/board.helpers";
import { cn } from "@/shared/utils";

// As wide as the viewport's height allows once the site header, board header, a hint, the
// rules line and page padding (about 16rem) are taken off, so a short laptop screen fits it all.
export function BoardScreen({ children }: { children: ReactNode }) {
  return (
    <section className="flex w-full max-w-[min(42rem,max(20rem,calc(100dvh_-_16rem)))] flex-col gap-4">
      {children}
    </section>
  );
}

export function BoardHeader({ children }: { children: ReactNode }) {
  return <div className="flex items-center justify-between gap-2">{children}</div>;
}

export function BoardHeading({ children }: { children: ReactNode }) {
  return <div className="mr-auto">{children}</div>;
}

export function BoardTitle({ children }: { children: string }) {
  return <h1 className="font-heading text-lg font-semibold tracking-tight">{children}</h1>;
}

export function BoardStats({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 font-mono text-xs text-muted-foreground tabular-nums">
      {children}
    </div>
  );
}

export function BoardMoves({ children }: { children: string }) {
  return <p>{children}</p>;
}

/** A timer role is not announced as it ticks; read, it says what the numbers are. */
export function BoardTime({ label, children }: { label: string; children: string }) {
  return (
    <p role="timer" className="flex items-center gap-1">
      <Timer aria-hidden="true" className="size-3" />
      <span className="sr-only">{label} </span>
      {children}
    </p>
  );
}

export function BoardActions({ children }: { children: ReactNode }) {
  return <div className="flex gap-2">{children}</div>;
}

/** Stays in the accessibility tree while empty, so its next text is announced. */
export function HintMessage({ children }: { children: ReactNode }) {
  return (
    <output aria-live="polite" className="empty:sr-only">
      {children}
    </output>
  );
}

export function HintText({ children }: { children: string }) {
  return (
    <span className="flex items-start gap-2 rounded-lg bg-accent px-3 py-2 text-left text-xs text-accent-foreground animate-in fade-in slide-in-from-top-1">
      <Lightbulb aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      {children}
    </span>
  );
}

export function BoardFrame({ children }: { children: ReactNode }) {
  return <div className="relative">{children}</div>;
}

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

export function BoardGrid({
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

export function CellButton({
  region,
  edges,
  corner,
  hinted,
  highlighted,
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
  /** In the region the shown hint names: every cell of it gets a ring, so the region stands out. */
  highlighted: boolean;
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
        "relative flex aspect-square items-center justify-center transition-transform focus-visible:z-10 focus-visible:rounded-none focus-visible:-outline-offset-2",
        REGIONS[region % REGIONS.length],
        edgeClasses(edges),
        corner && CORNERS[corner],
        !solved && "motion-safe:active:scale-95",
        // Forced colours drop the ring (a shadow), so an outline marks the region there.
        highlighted &&
          "inset-ring-[3px] inset-ring-grid-line/50 forced-colors:outline-2 forced-colors:-outline-offset-4 forced-colors:outline-[Highlight] forced-colors:outline-solid",
        hinted &&
          "after:pointer-events-none after:absolute after:inset-0 after:animate-pulse after:shadow-[inset_0_0_0_2px_var(--star)] motion-reduce:after:animate-none",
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
      className="size-[45%] text-cross drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)] animate-in fade-in zoom-in-75 duration-100 motion-reduce:animate-none"
    />
  );
}

export function SolvedOverlay({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-xl bg-background/60 backdrop-blur-sm animate-in fade-in duration-300">
      {children}
    </div>
  );
}

export function SolvedStar() {
  return (
    <Star
      aria-hidden="true"
      className="size-12 fill-star stroke-[1.5] text-star-outline drop-shadow-lg animate-in zoom-in-0 spin-in-180 duration-500 motion-reduce:animate-none"
    />
  );
}

export function GeneratingIcon() {
  return <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />;
}

export function SolvedTitle({ children }: { children: string }) {
  return <p className="font-heading text-lg font-semibold tracking-tight">{children}</p>;
}

export function SolvedStats({ children }: { children: string }) {
  return <p className="-mt-3 font-mono text-sm text-muted-foreground tabular-nums">{children}</p>;
}

/** Always in the page, so screen readers announce the text the moment it appears. */
export function SolvedAnnouncement({ children }: { children: ReactNode }) {
  return (
    <output aria-live="polite" className="sr-only">
      {children}
    </output>
  );
}

export function RulesReminder({ children }: { children: string }) {
  return <p className="text-center text-xs text-muted-foreground">{children}</p>;
}

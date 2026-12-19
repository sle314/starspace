import { Lightbulb, LoaderCircle, Star, X } from "lucide-react";
import type { KeyboardEventHandler, ReactNode, Ref } from "react";
import type { CellState } from "@/game/rules";
import type { Edges, GridCorner } from "@/play/board.helpers";
import { cn } from "@/shared/utils";

export function BoardScreen({ children }: { children: ReactNode }) {
  return <section className="flex w-full max-w-md flex-col gap-4">{children}</section>;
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

export function BoardMoves({ children }: { children: string }) {
  return <p className="font-mono text-xs text-muted-foreground tabular-nums">{children}</p>;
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
      <Lightbulb aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-star" />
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
  children,
}: {
  size: number;
  solved: boolean;
  label: string;
  children: ReactNode;
}) {
  return (
    <fieldset
      aria-label={label}
      className={cn(
        "m-0 grid w-full min-w-0 border-0 p-0 overflow-hidden rounded-xl shadow-lg ring-1 ring-foreground/10 transition-opacity duration-300 animate-in fade-in zoom-in-95 motion-reduce:animate-none",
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

const EDGES = {
  top: ["border-t", "border-t-2"],
  right: ["border-r", "border-r-2"],
  bottom: ["border-b", "border-b-2"],
  left: ["border-l", "border-l-2"],
} as const;
const EDGE_COLOURS = {
  top: ["border-t-foreground/10", "border-t-foreground/55"],
  right: ["border-r-foreground/10", "border-r-foreground/55"],
  bottom: ["border-b-foreground/10", "border-b-foreground/55"],
  left: ["border-l-foreground/10", "border-l-foreground/55"],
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
        // `touch-manipulation`: a quick second tap places a star rather than zooming on phones.
        "relative flex aspect-square touch-manipulation items-center justify-center transition-transform focus-visible:z-10 focus-visible:rounded-none focus-visible:-outline-offset-2",
        REGIONS[region % REGIONS.length],
        edgeClasses(edges),
        corner && CORNERS[corner],
        !solved && "motion-safe:active:scale-95",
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
          "size-2/3 fill-current drop-shadow-sm transition-transform duration-150 animate-in zoom-in-50 spin-in-45 motion-reduce:animate-none",
          conflict ? "text-star-conflict animate-shake" : "text-star",
          solved && "scale-110",
        )}
      />
    );
  }
  if (state === "empty") return null;
  return (
    <X
      aria-hidden="true"
      strokeWidth={2.5}
      className={cn(
        "size-2/5 text-cross animate-in fade-in zoom-in-75 duration-100 motion-reduce:animate-none",
        state === "auto-cross" && "opacity-60",
      )}
    />
  );
}

export function RegionNumber({ named, children }: { named: boolean; children: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-0.5 left-1 font-mono text-[0.6rem] leading-none tabular-nums",
        named ? "font-bold text-foreground" : "text-foreground/55",
      )}
    >
      {children}
    </span>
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
      className="size-12 fill-current text-star drop-shadow-lg animate-in zoom-in-0 spin-in-180 duration-500 motion-reduce:animate-none"
    />
  );
}

export function GeneratingIcon() {
  return <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />;
}

export function SolvedTitle({ children }: { children: string }) {
  return <p className="font-heading text-lg font-semibold tracking-tight">{children}</p>;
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

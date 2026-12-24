import { Lightbulb, LoaderCircle, Star, Timer } from "lucide-react";
import type { ReactNode } from "react";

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

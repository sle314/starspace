import { Lightbulb } from "lucide-react";
import Link from "next/link";
import type { ReactNode, Ref } from "react";
import { buttonVariants } from "@/shared/ui/button";

// Stacked, the step and the controls take the page's width, and the grid (`LessonFrame`) the
// height left once the site header, title, step panel, refusal note, controls and page padding
// (about 29rem) are taken off. On a short phone the title is left to screen readers (the header
// names the page), which makes that about 26rem, and the grid may shrink to 15rem so Next
// stays on screen. On a screen wider than tall the step sits beside the grid, which then gives
// up the header, title and padding in height, and the page padding, gap and narrowest panel
// (with room for a scrollbar) in width. A step too long for the room beside the grid
// lengthens the page rather than hiding behind a scroll.
export function LessonScreen({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 landscape:[--lesson-board:min(42rem,max(12rem,min(calc(100dvh_-_11rem),calc(100vw_-_19rem))))] landscape:grid landscape:min-h-[calc(var(--lesson-board)_+_2.75rem)] landscape:w-fit landscape:max-w-none landscape:grid-cols-[auto_minmax(14rem,22rem)] landscape:grid-rows-[auto_1fr_auto_auto] landscape:[grid-template-areas:'title_title'_'board_panel'_'board_note'_'board_controls']">
      {children}
    </section>
  );
}

export function LessonTitle({ children }: { children: string }) {
  return (
    <h1 className="font-heading text-lg font-semibold tracking-tight portrait:[@media(max-height:45rem)]:sr-only landscape:[grid-area:title]">
      {children}
    </h1>
  );
}

/** Above or beside the grid, so a thumb on the board doesn't hide it. Stacked, every step fits
 * its least height (more on a narrow phone, where lines wrap sooner), so the grid stays put; a
 * longer one grows the panel rather than scrolling it, as a scrolling panel hides its cut-off
 * text. */
export function StepPanel({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-50 flex-col rounded-lg bg-accent px-4 py-3 text-left text-sm text-accent-foreground min-[22.5rem]:min-h-44 landscape:min-h-0 landscape:[grid-area:panel]">
      {children}
    </div>
  );
}

/** Read out as each step comes. */
export function StepAnnouncement({ children }: { children: ReactNode }) {
  return (
    <output aria-live="polite" className="flex flex-col gap-2">
      {children}
    </output>
  );
}

/** Its own live region, so asking for a hint reads out the hint and not the whole step again. */
export function HintNote({ children }: { children: ReactNode }) {
  return (
    <output aria-live="polite" className="block [&:not(:empty)]:mt-2">
      {children}
    </output>
  );
}

export function StepProgress({ children }: { children: string }) {
  return (
    <span className="font-mono text-xs text-accent-foreground/70 tabular-nums">{children}</span>
  );
}

export function StepText({ children }: { children: string }) {
  return <span className="block">{children}</span>;
}

export function StepIdea({ children }: { children: string }) {
  // Muted on the panel's accent background, at a strength that keeps 4.5:1 in both themes.
  return <span className="block text-accent-foreground/70">{children}</span>;
}

/** Stays in the page while empty, so a refusal's text is announced as it appears, and keeps
 * room for two lines, so the grid doesn't move when one does. */
export function RefusalNote({ children }: { children: ReactNode }) {
  return (
    <output
      aria-live="polite"
      className="block h-8 text-xs text-destructive landscape:[grid-area:note]"
    >
      {children}
    </output>
  );
}

export function RefusalText({ children }: { children: string }) {
  return <span className="block animate-in fade-in motion-reduce:animate-none">{children}</span>;
}

export function LessonHintText({ children }: { children: string }) {
  return (
    <span className="flex items-start gap-2 text-left text-xs">
      <Lightbulb aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      {children}
    </span>
  );
}

export function LessonFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[min(42rem,max(16rem,calc(100dvh_-_29rem)))] portrait:[@media(max-height:45rem)]:max-w-[min(42rem,max(15rem,calc(100dvh_-_26rem)))] landscape:mx-0 landscape:w-(--lesson-board) landscape:max-w-none landscape:self-start landscape:[grid-area:board]">
      {children}
    </div>
  );
}

export function StepControls({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 landscape:[grid-area:controls]">
      {children}
    </div>
  );
}

export function ControlGroup({ children }: { children: ReactNode }) {
  return <div className="flex gap-2">{children}</div>;
}

export function DoneTitle({ children }: { children: string }) {
  return <span className="block font-heading text-base font-semibold">{children}</span>;
}

export function PlayLink({ ref, children }: { ref: Ref<HTMLAnchorElement>; children: string }) {
  return (
    <Link ref={ref} href="/" className={buttonVariants({ size: "lg" })}>
      {children}
    </Link>
  );
}

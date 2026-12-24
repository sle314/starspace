import { GraduationCap, LoaderCircle, Star } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function MenuBox({ children }: { children: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-10 py-8 text-center">{children}</section>
  );
}

export function MenuHeading({ children }: { children: ReactNode }) {
  return <div className="space-y-2">{children}</div>;
}

export function MenuTitle({ children }: { children: string }) {
  return (
    <h1 className="flex items-center justify-center gap-2 font-heading text-3xl font-semibold tracking-tight">
      <Star aria-hidden="true" className="size-6 fill-star stroke-[1.5] text-star-outline" />
      {children}
    </h1>
  );
}

export function MenuTagline({ children }: { children: string }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export function MenuControls({ children }: { children: ReactNode }) {
  return <div className="flex flex-col items-center gap-6">{children}</div>;
}

/** Native radios in a fieldset: arrow keys move between them, and the legend names the group. */
export function LevelGroup({
  legend,
  disabled,
  describedBy,
  hydrated,
  children,
}: {
  legend: string;
  disabled: boolean;
  /** The note that says why the size moved the choice, read out with the group. */
  describedBy: string;
  hydrated: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset
      disabled={disabled}
      aria-describedby={describedBy}
      data-hydrated={hydrated || undefined}
      className="m-0 flex min-w-0 items-center gap-4 border-0 p-0"
    >
      <legend className="float-left mr-4 text-sm text-muted-foreground">{legend}</legend>
      <div className="flex gap-1 rounded-lg bg-secondary p-1">{children}</div>
    </fieldset>
  );
}

export function LevelChoice({
  checked,
  disabled,
  onChoose,
  children,
}: {
  checked: boolean;
  disabled: boolean;
  onChoose: () => void;
  children: string;
}) {
  return (
    // The radio, unseen, lies over its label, so a click or tap lands on the radio itself.
    <label className="relative">
      <input
        type="radio"
        name="level"
        checked={checked}
        disabled={disabled}
        // A click, not a change: a size can show a level checked that isn't the stored choice,
        // and choosing it then changes nothing the radio could report. Arrow keys click too.
        onClick={onChoose}
        readOnly
        className="peer absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
      <span className="block rounded-md px-3 py-1.5 text-sm text-secondary-foreground/70 transition-colors peer-checked:bg-background peer-checked:font-medium peer-checked:text-foreground peer-checked:shadow-sm forced-colors:peer-checked:bg-[Highlight] forced-colors:peer-checked:text-[HighlightText] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground peer-focus-visible:outline-solid peer-disabled:opacity-40">
        {children}
      </span>
    </label>
  );
}

/** Announced as it changes, so a size that moves the choice says so where it happens. */
export function LevelNote({ id, children }: { id: string; children: ReactNode }) {
  return (
    <output id={id} aria-live="polite" className="-mt-4 min-h-4 text-xs text-muted-foreground">
      {children}
    </output>
  );
}

export function SizeRow({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-4">{children}</div>;
}

export function SizeLabel({ children }: { children: string }) {
  return <span className="text-sm text-muted-foreground">{children}</span>;
}

export function SizeStepper({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-secondary px-1 py-1">{children}</div>
  );
}

export function SizeValue({ children }: { children: string }) {
  return <output className="w-16 font-mono text-sm font-medium tabular-nums">{children}</output>;
}

export function StartIcon({ generating }: { generating: boolean }) {
  return generating ? (
    <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
  ) : (
    <Star aria-hidden="true" />
  );
}

export function MenuStatus({ children }: { children: ReactNode }) {
  return (
    <output aria-live="polite" className="min-h-5 text-sm text-destructive">
      {children}
    </output>
  );
}

export function ControlsHelp({ children }: { children: ReactNode }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {children}
    </ul>
  );
}

export function LearnLink({ children }: { children: string }) {
  return (
    <Link
      href="/learn"
      className="-mt-6 flex items-center gap-1.5 text-sm underline-offset-4 hover:underline"
    >
      <GraduationCap aria-hidden="true" className="size-4" />
      {children}
    </Link>
  );
}

export function ControlsHelpItem({ children }: { children: string }) {
  return <li>{children}</li>;
}

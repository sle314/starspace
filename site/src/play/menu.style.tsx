import { LoaderCircle, Star } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/shared/ui/button";

/** Focusable while disabled, which drops the `disabled` attribute Button's dimming keys on. */
export function StartButton(props: Omit<ComponentProps<typeof Button>, "className">) {
  return (
    <Button {...props} className="aria-disabled:pointer-events-none aria-disabled:opacity-50" />
  );
}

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
      <Star aria-hidden="true" className="size-6 fill-current text-star" />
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

export function ControlsHelpItem({ children }: { children: string }) {
  return <li>{children}</li>;
}

import type { ReactNode } from "react";

export function GameScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center animate-in fade-in duration-300">
      {children}
    </div>
  );
}

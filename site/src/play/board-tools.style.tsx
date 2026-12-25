import type { ReactNode } from "react";

export function ToolsRow({ children }: { children: ReactNode }) {
  return <div className="flex gap-2">{children}</div>;
}

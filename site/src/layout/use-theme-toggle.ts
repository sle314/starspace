import { useSyncExternalStore } from "react";
import { applyTheme, chosenTheme, subscribeToTheme } from "@/layout/theme";
import { nextTheme } from "@/layout/theme-toggle.helpers";

export function useThemeToggle() {
  const current = useSyncExternalStore(subscribeToTheme, chosenTheme, () => "system" as const);
  return { current, toggle: () => applyTheme(nextTheme(current)) };
}

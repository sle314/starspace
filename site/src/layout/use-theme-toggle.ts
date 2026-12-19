import { useSyncExternalStore } from "react";
import { applyTheme, chosenTheme, subscribeToTheme } from "@/layout/theme";
import { nextTheme, type ThemeLabels } from "@/layout/theme-toggle.helpers";

export function useThemeToggle(labels: ThemeLabels, toggleLabels: ThemeLabels) {
  const current = useSyncExternalStore(subscribeToTheme, chosenTheme, () => "system" as const);
  return {
    current,
    title: labels[current],
    label: toggleLabels[current],
    toggle: () => applyTheme(nextTheme(current)),
  };
}

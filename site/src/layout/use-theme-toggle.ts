import { applyTheme, themeStore } from "@/layout/theme";
import { nextTheme } from "@/layout/theme-toggle.helpers";
import { useStore } from "@/shared/use-store";

export function useThemeToggle() {
  const current = useStore(themeStore);
  return { current, toggle: () => applyTheme(nextTheme(current)) };
}

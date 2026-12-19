import { useEffect } from "react";
import { paintChosenTheme } from "@/layout/theme";

export function useGlobalError() {
  // Rendered on the client, the page replaces <html> without running its head script.
  useEffect(paintChosenTheme, []);
}

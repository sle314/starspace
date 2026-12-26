"use client";

import { useTranslations } from "next-intl";
import { ThemeIcon } from "@/layout/theme-toggle.style";
import { useThemeToggle } from "@/layout/use-theme-toggle";
import { Button } from "@/shared/ui/button";

export function ThemeToggle() {
  const t = useTranslations("theme");
  const { current, toggle } = useThemeToggle();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={t("toggle", { current })}
      title={t(current)}
    >
      <ThemeIcon theme={current} />
    </Button>
  );
}

import { getTranslations } from "next-intl/server";
import { HeaderLink, SiteHeaderBar, SiteHeaderRow, SiteNameLink } from "@/layout/site-header.style";
import { ThemeToggle } from "@/layout/theme-toggle";

export async function SiteHeader() {
  const t = await getTranslations();
  return (
    <SiteHeaderBar>
      <SiteHeaderRow>
        <SiteNameLink href="/">{t("site.name")}</SiteNameLink>
        <HeaderLink href="/learn">{t("learn.link")}</HeaderLink>
        <ThemeToggle />
      </SiteHeaderRow>
    </SiteHeaderBar>
  );
}

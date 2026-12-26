import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { clientMessages } from "@/i18n";
import { RootBody, RootHtml, RootMain, SkipLink } from "@/layout/root.style";
import { SiteHeader } from "@/layout/site-header";
import { ThemeScript } from "@/layout/theme-script";
import { metadataBase } from "@/shared/metadata-base";
import "./globals.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("site");
  return {
    metadataBase,
    title: { default: t("name"), template: `%s · ${t("name")}` },
    description: t("description"),
    openGraph: { siteName: t("name"), type: "website", description: t("description") },
  };
}

// The page background of each theme, for the browser's own bars.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a080c" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("site");
  const messages = clientMessages(await getMessages());
  return (
    <RootHtml sans={sans} mono={mono}>
      <head>
        <ThemeScript />
      </head>
      <RootBody>
        <SkipLink>{t("skipToContent")}</SkipLink>
        <NextIntlClientProvider messages={messages}>
          <SiteHeader />
          <RootMain>{children}</RootMain>
        </NextIntlClientProvider>
      </RootBody>
    </RootHtml>
  );
}

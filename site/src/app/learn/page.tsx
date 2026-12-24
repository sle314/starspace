import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Lesson } from "@/learn/lesson";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("learn");
  return { title: t("title"), description: t("description") };
}

export default function LearnPage() {
  return <Lesson />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireCreator } from "@/server/session";
import { PlaceholderPage } from "../_shell/placeholder-page";
import { PLACEHOLDER_SECTIONS, parsePlaceholderSection } from "../_shell/placeholder-sections";

const SUBTITLE = "This page isn’t part of the demo yet.";

export function generateStaticParams() {
  return Object.keys(PLACEHOLDER_SECTIONS).map((section) => ({ section }));
}

export async function generateMetadata({ params }: PageProps<"/[section]">): Promise<Metadata> {
  const section = parsePlaceholderSection((await params).section);
  return { title: section ? PLACEHOLDER_SECTIONS[section] : "Not found" };
}

/** Messages, Analytics and the other sidebar pages the Figma never draws. */
export default function SectionPage({ params }: PageProps<"/[section]">) {
  return (
    <Suspense fallback={<PlaceholderPage title={<span className="invisible">Loading</span>} subtitle={SUBTITLE} />}>
      <SignedInSection params={params} />
    </Suspense>
  );
}

async function SignedInSection({ params }: Pick<PageProps<"/[section]">, "params">) {
  const section = parsePlaceholderSection((await params).section);
  if (section === null) notFound();
  await requireCreator();
  return <PlaceholderPage title={PLACEHOLDER_SECTIONS[section]} subtitle={SUBTITLE} />;
}

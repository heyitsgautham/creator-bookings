import type { Metadata } from "next";
import { Suspense } from "react";
import { readWebsitePreview } from "@/server/profile";
import { requireCreator } from "@/server/session";
import { WebsiteBuilder } from "./_builder/website-builder";

export const metadata: Metadata = { title: "Your website" };

/**
 * 3g, after profile completion and again from the sidebar's "YOUR WEBSITE" card. It opens in the creator's
 * saved look, with their own name, photo and address in the preview.
 */
export default function WebsitePage() {
  return (
    <div className="min-h-dvh bg-white">
      <Suspense fallback={null}>
        <WebsiteForCreator />
      </Suspense>
    </div>
  );
}

async function WebsiteForCreator() {
  const preview = await readWebsitePreview(await requireCreator());
  return (
    <WebsiteBuilder
      owner={{ fullName: preview.fullName, username: preview.username, avatarUrl: preview.avatarUrl }}
      initialColor={preview.color}
      initialFont={preview.font}
    />
  );
}

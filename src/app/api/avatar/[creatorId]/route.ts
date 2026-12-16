import { parseCreatorId } from "@/domain/ids";
import { readAvatar } from "@/server/avatar";

/** Serves a creator's public profile photo. URLs carry a version, so responses cache for a year. */
export async function GET(_request: Request, { params }: RouteContext<"/api/avatar/[creatorId]">) {
  const creatorId = parseCreatorId((await params).creatorId);
  const avatar = creatorId === null ? null : await readAvatar(creatorId);
  if (avatar === null) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(avatar), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}

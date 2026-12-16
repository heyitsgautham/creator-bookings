import { redirect } from "next/navigation";
import { parseDemoState } from "@/domain/demo-state";
import { moveNextCall } from "@/server/demo-states";
import { requireCreator } from "@/server/session";

/**
 * One-click links for the README: /demo/c1, /demo/c48 and /demo/c50 move the signed-in creator's seeded
 * Kabir call to that frame's clock state and open Bookings. It changes only that one demo call, which is
 * why a plain GET link is acceptable here.
 */
export async function GET(_request: Request, { params }: RouteContext<"/demo/[state]">) {
  const state = parseDemoState((await params).state);
  if (state === null) return new Response("Unknown demo state. Use c1, c48 or c50.", { status: 404 });
  const creatorId = await requireCreator();
  await moveNextCall({ creatorId, state, now: new Date() });
  redirect("/bookings");
}

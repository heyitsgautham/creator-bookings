import "server-only";
import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import type { DemoDelivery } from "../outbox";

/*
 * better-auth's reset endpoint sends the link through a callback and answers the browser itself, so the
 * link is parked here against the request and attached to that same response on the way out.
 */
const parked = new WeakMap<Request, DemoDelivery>();

export function parkDemoDelivery(request: Request | undefined, delivery: DemoDelivery): void {
  if (request) parked.set(request, delivery);
}

export function demoDeliveryPlugin() {
  return {
    id: "demo-delivery",
    hooks: {
      after: [
        {
          matcher: (ctx) => ctx.path === "/request-password-reset",
          handler: createAuthMiddleware(async (ctx) => {
            const delivery = ctx.request ? parked.get(ctx.request) : undefined;
            if (!ctx.request || !delivery) return;
            parked.delete(ctx.request);
            return ctx.json({ status: true, demoDelivery: delivery });
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
}

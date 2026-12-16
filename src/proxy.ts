import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * A fast, cookie-only check that sends signed-out visitors to sign in before any page renders.
 * It only reads whether a session cookie exists; requireCreator still validates the session on the server.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  return NextResponse.redirect(new URL("/sign-in", request.url));
}

export const config = {
  // Everything except the landing page, sign-in, reset, privacy, terms, the APIs, static files and Next internals.
  matcher: ["/((?!api|_next|sign-in|reset-password|privacy|terms|fans|favicon.ico|.*\\..*).+)"],
};

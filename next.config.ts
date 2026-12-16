import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/*
 * Every script, style, font and image comes from this origin. Next inlines its bootstrap and RSC payload scripts
 * and React writes style attributes, so both need 'unsafe-inline' without per-request nonces, which would make every
 * page dynamic. React's dev overlay needs 'unsafe-eval', so only dev gets it. Photos being cropped are blob: URLs.
 * Google sign-in leaves by a top-level navigation, which CSP doesn't govern.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/* The app uses the clipboard for "Copy link" and nothing else that needs a permission. */
const permissionsPolicy = ["camera=()", "microphone=()", "geolocation=()", "payment=()", "usb=()"].join(", ");

const nextConfig: NextConfig = {
  // Lets several dev servers run from one checkout without sharing a build folder.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: permissionsPolicy },
        ],
      },
    ];
  },
};

export default nextConfig;

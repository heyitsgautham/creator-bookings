/*
 * The harness deletes and rewrites rows, so it only runs against a database on this machine unless the caller
 * says otherwise with E2E_ALLOW_REMOTE_DB=1. Messages name the host only, never the URL, which holds the password.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export type DatabaseCheck = { ok: true } | { ok: false; reason: string };

/** A Unix socket directory (`/tmp`, or `%2Ftmp` when written as the URL's host) is local too. */
function isLocalHost(host: string): boolean {
  return host === "" || LOCAL_HOSTS.has(host) || host.startsWith("/") || host.toLowerCase().startsWith("%2f");
}

/** Whether the harness may write to the database at `url`. `allowRemote` is E2E_ALLOW_REMOTE_DB. */
export function checkTestDatabase(url: string, allowRemote: string | undefined): DatabaseCheck {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, reason: "DATABASE_URL is not a valid URL." };
  }
  // libpq lets a `host` parameter override the URL's host, as in postgres:///db?host=/tmp.
  const host = parsed.searchParams.get("host") ?? parsed.hostname;
  if (isLocalHost(host) || allowRemote === "1") return { ok: true };
  return {
    ok: false,
    reason:
      `DATABASE_URL points at ${host}, which is not this machine. The e2e and visual harness deletes and rewrites ` +
      "rows, so it runs only against a local, disposable database. Set E2E_ALLOW_REMOTE_DB=1 to run it there anyway.",
  };
}

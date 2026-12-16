import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { serverEnv } from "../env";
import * as schema from "./schema";

function createDb() {
  const pool = new Pool({ connectionString: serverEnv().databaseUrl, max: 5 });
  return drizzle({ client: pool, schema });
}

export type Db = ReturnType<typeof createDb>;

declare global {
  // Dev reloads re-run this module; the pool survives them here instead of leaking connections.
  var creatorBookingsDb: Db | undefined;
}

export const db: Db = globalThis.creatorBookingsDb ?? createDb();
if (process.env.NODE_ENV !== "production") globalThis.creatorBookingsDb = db;

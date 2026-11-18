import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";

const globalForDb = globalThis as unknown as { __kwDb?: Client; __kwDbLogged?: boolean };

/** Walk up from cwd to the folder holding package.json, so the local DB is always found. */
function projectRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 6; i += 1) {
    if (fs.existsSync(path.join(dir, "package.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

function resolveTarget(): { url: string; authToken?: string; label: string } {
  const raw = process.env.TURSO_DATABASE_URL?.trim();

  if (raw && /^(libsql|https?|wss?):/.test(raw)) {
    return { url: raw, authToken: process.env.TURSO_AUTH_TOKEN?.trim(), label: "turso" };
  }

  const file = raw && raw !== "" ? raw.replace(/^file:/, "") : "local.db";
  const absolute = path.isAbsolute(file) ? file : path.join(projectRoot(), file);
  return { url: `file:${absolute}`, label: absolute };
}

function createDb(): Client {
  const target = resolveTarget();

  if (process.env.NODE_ENV !== "production" && !globalForDb.__kwDbLogged) {
    globalForDb.__kwDbLogged = true;
    console.log(`[db] using ${target.label}`);
  }

  return createClient({ url: target.url, authToken: target.authToken });
}

export const db: Client = globalForDb.__kwDb ?? createDb();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__kwDb = db;
}

/**
 * libsql returns Row instances (arrays with helper methods) which can't cross the
 * server -> client component boundary, so every row is flattened into a plain object.
 */
function plain<T>(row: unknown): T {
  return { ...(row as Record<string, unknown>) } as T;
}

/** Single row or null. */
export async function one<T>(sql: string, args: unknown[] = []): Promise<T | null> {
  const res = await db.execute({ sql, args: args as never });
  return res.rows[0] ? plain<T>(res.rows[0]) : null;
}

/** All rows. */
export async function many<T>(sql: string, args: unknown[] = []): Promise<T[]> {
  const res = await db.execute({ sql, args: args as never });
  return res.rows.map((row) => plain<T>(row));
}

/** True when the app is pointed at a real Turso database. */
export const isRemoteDb = Boolean(
  process.env.TURSO_DATABASE_URL && /^(libsql|https?|wss?):/.test(process.env.TURSO_DATABASE_URL),
);

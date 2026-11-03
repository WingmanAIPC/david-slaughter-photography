import "server-only";
import fs from "node:fs";
import path from "node:path";

// One SQL dialect for every database: plain SQL with `?` placeholders that runs on
// SQLite/libSQL and Postgres.
//   - TURSO_DATABASE_URL (or DATABASE_URL = libsql://…) → Turso (production)
//   - DATABASE_URL / POSTGRES_URL = postgres://…        → Postgres / Supabase
//   - otherwise                                          → local SQLite file at data/studio.db

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  src TEXT NOT NULL,
  thumb TEXT NOT NULL,
  w INTEGER NOT NULL,
  h INTEGER NOT NULL,
  color TEXT NOT NULL,
  file TEXT NOT NULL,
  added_at TEXT NOT NULL
);
`;

export function schemaStatements(dialect: "sqlite" | "postgres") {
  const statements = SCHEMA.split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  // Supabase exposes the public schema through its REST API. Row level security with
  // no policies blocks that path; the app connects as the table owner and bypasses it.
  if (dialect === "postgres") statements.push("ALTER TABLE settings ENABLE ROW LEVEL SECURITY", "ALTER TABLE photos ENABLE ROW LEVEL SECURITY");
  return statements;
}

export type Value = string | number | null;
export type Statement = { sql: string; args?: Value[] };

type Driver = {
  dialect: "sqlite" | "postgres";
  query(sql: string, args: Value[]): Promise<Record<string, unknown>[]>;
  batch(statements: Statement[]): Promise<void>;
};

let driver: Driver | null = null;
let ready: Promise<void> | null = null;

function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

/** `?` placeholders → `$1, $2…` for Postgres */
function toPg(sql: string) {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

async function createDriver(): Promise<Driver> {
  const url = databaseUrl();

  if (/^postgres(ql)?:\/\//.test(url)) {
    const { default: postgres } = await import("postgres");
    // Strip provider-specific query params (e.g. Supabase's `supa=`); SSL is set explicitly.
    const clean = new URL(url);
    const local = ["localhost", "127.0.0.1"].includes(clean.hostname);
    clean.search = "";
    const sql = postgres(clean.toString(), {
      ssl: local ? false : "require",
      prepare: false, // required for Supabase's transaction pooler (port 6543)
      max: process.env.VERCEL ? 1 : 5,
      idle_timeout: 20,
      connect_timeout: 15,
      onnotice: () => {},
    });
    return {
      dialect: "postgres",
      async query(text, args) {
        const rows = await sql.unsafe(toPg(text), args as never[]);
        return rows.map((r) => ({ ...r }));
      },
      async batch(statements) {
        await sql.begin(async (tx) => {
          for (const s of statements) await tx.unsafe(toPg(s.sql), (s.args ?? []) as never[]);
        });
      },
    };
  }

  // Turso: TURSO_* is what Turso's Vercel Marketplace integration provisions
  const tursoUrl = process.env.TURSO_DATABASE_URL || (/^(libsql|https?):\/\//.test(url) ? url : "");
  let client;
  if (tursoUrl) {
    // the web client is pure fetch — no native binary needed in serverless functions
    const { createClient } = await import("@libsql/client/web");
    client = createClient({ url: tursoUrl, authToken: process.env.TURSO_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN || undefined });
  } else {
    if (process.env.VERCEL) {
      throw new Error("No database configured — connect Turso to this Vercel project (Storage → Turso) or set TURSO_DATABASE_URL.");
    }
    const { createClient } = await import("@libsql/client");
    const file = "data/studio.db";
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    client = createClient({ url: `file:${file}` });
  }
  return {
    dialect: "sqlite",
    async query(text, args) {
      const res = await client.execute({ sql: text, args });
      return res.rows.map((r) => ({ ...r }));
    },
    async batch(statements) {
      await client.batch(
        statements.map((s) => ({ sql: s.sql, args: s.args ?? [] })),
        "write"
      );
    },
  };
}

async function bootstrap(d: Driver) {
  // One cheap round trip on warm databases; the schema only when it's missing.
  // `photos` is the newest table, so its absence also catches older databases.
  try {
    await d.query("SELECT 1 FROM photos LIMIT 1", []);
  } catch {
    await d.batch(schemaStatements(d.dialect).map((sql) => ({ sql })));
  }
}

async function getDriver() {
  driver ??= await createDriver();
  ready ??= bootstrap(driver).catch((e) => {
    ready = null; // retry on the next request
    throw e;
  });
  await ready;
  return driver;
}

export type Row = Record<string, unknown>;

export async function all<T = Row>(sql: string, args: Value[] = []): Promise<T[]> {
  const d = await getDriver();
  return (await d.query(sql, args)) as T[];
}

export async function one<T = Row>(sql: string, args: Value[] = []): Promise<T | null> {
  const rows = await all<T>(sql, args);
  return rows[0] ?? null;
}

export async function run(sql: string, args: Value[] = []) {
  const d = await getDriver();
  await d.query(sql, args);
}

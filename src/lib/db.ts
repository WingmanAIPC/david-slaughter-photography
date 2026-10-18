import "server-only";
import fs from "node:fs";
import path from "node:path";

// One SQL dialect for every database: plain SQL with `?` placeholders that runs on
// SQLite/libSQL and Postgres.
//   - TURSO_DATABASE_URL (or DATABASE_URL = libsql://…) → Turso (production)
//   - DATABASE_URL / POSTGRES_URL = postgres://…        → Postgres / Supabase
//   - otherwise                                          → local SQLite file at data/studio.db

const SCHEMA = `
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  organization TEXT,
  audience TEXT,
  service TEXT,
  package TEXT,
  event_date TEXT,
  start_time TEXT,
  end_time TEXT,
  location TEXT,
  message TEXT,
  estimate_json TEXT,
  estimate_total INTEGER,
  source TEXT,
  notes TEXT,
  last_contacted_at TEXT,
  followups_sent INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS bookings_date ON bookings(event_date);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  number TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'invoice',
  booking_id TEXT,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_org TEXT,
  issue_date TEXT NOT NULL,
  due_date TEXT,
  items_json TEXT NOT NULL,
  tax_rate REAL NOT NULL DEFAULT 0,
  discount INTEGER NOT NULL DEFAULT 0,
  deposit_percent INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  subtotal INTEGER NOT NULL DEFAULT 0,
  tax INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  amount_paid INTEGER NOT NULL DEFAULT 0,
  sent_at TEXT,
  paid_at TEXT,
  reminders_sent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS invoices_booking ON invoices(booking_id);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  method TEXT NOT NULL,
  reference TEXT UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS calendar_blocks (
  id TEXT PRIMARY KEY,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'blocked',
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS email_templates (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  trigger TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  delay_days INTEGER NOT NULL DEFAULT 0,
  attach_brochure INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS email_log (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  html TEXT NOT NULL,
  template_key TEXT,
  booking_id TEXT,
  invoice_id TEXT,
  status TEXT NOT NULL,
  provider TEXT,
  error TEXT,
  attachments TEXT
);
CREATE INDEX IF NOT EXISTS email_log_booking ON email_log(booking_id);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

const TABLES = ["bookings", "invoices", "payments", "calendar_blocks", "email_templates", "email_log", "settings"];

export function schemaStatements(dialect: "sqlite" | "postgres") {
  const statements = SCHEMA.split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  // Supabase exposes the public schema through its REST API. Row level security with
  // no policies blocks that path; the app connects as the table owner and bypasses it.
  if (dialect === "postgres") statements.push(...TABLES.map((t) => `ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY`));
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
  // One cheap round trip on warm databases; full schema + seed only when needed.
  let needsSchema = false;
  try {
    const [row] = await d.query("SELECT (SELECT COUNT(*) FROM email_templates) AS t, (SELECT COUNT(*) FROM settings) AS s", []);
    const { defaultTemplates } = await import("./seed");
    if (Number(row.t) >= defaultTemplates.length && Number(row.s) >= 2) return;
  } catch {
    needsSchema = true;
  }
  if (needsSchema) await d.batch(schemaStatements(d.dialect).map((sql) => ({ sql })));
  const { seedStatements } = await import("./seed");
  await d.batch(seedStatements());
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

export function now() {
  return new Date().toISOString();
}

export function uid(prefix = "") {
  return prefix + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
}

export function token() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64url");
}

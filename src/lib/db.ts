import { createClient, type Client, type InArgs, type InStatement } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

// Online: set TURSO_DATABASE_URL + TURSO_AUTH_TOKEN. Locally it falls back to a SQLite file in ./data
function createDb() {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "meal-manager.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return createClient({ url: `file:${file}` });
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- one row per member per day; 1 = ate that meal, 0 = did not
  CREATE TABLE IF NOT EXISTS meals (
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    breakfast INTEGER NOT NULL DEFAULT 0,
    lunch INTEGER NOT NULL DEFAULT 0,
    dinner INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (member_id, date)
  );

  CREATE TABLE IF NOT EXISTS deposits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    amount REAL NOT NULL,
    note TEXT
  );

  -- meal (bazar) expenses; these drive the meal rate
  CREATE TABLE IF NOT EXISTS bazar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    amount REAL NOT NULL,
    description TEXT,
    member_id INTEGER REFERENCES members(id) ON DELETE SET NULL
  );

  -- fixed shared bills (rent, helping hand, garbage, electricity ...) per month
  CREATE TABLE IF NOT EXISTS common_bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month TEXT NOT NULL,
    name TEXT NOT NULL,
    amount REAL NOT NULL
  );

  -- login accounts; each account belongs to one member
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL UNIQUE REFERENCES members(id) ON DELETE CASCADE,
    phone TEXT UNIQUE,
    password_hash TEXT,
    google_sub TEXT UNIQUE,
    email TEXT,
    role TEXT NOT NULL DEFAULT 'member',     -- 'admin' | 'member'
    status TEXT NOT NULL DEFAULT 'pending',  -- 'pending' | 'approved'
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- token_hash is sha256 of the cookie value, so a leaked DB can't be used to log in
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  -- one-time password reset links an admin hands out; token_hash is sha256 of the link's token
  CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  -- "forgot password" requests from the login page, shown to admins until handled
  CREATE TABLE IF NOT EXISTS reset_requests (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    requested_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_meals_date ON meals(date);
  CREATE INDEX IF NOT EXISTS idx_deposits_date ON deposits(date);
  CREATE INDEX IF NOT EXISTS idx_bazar_date ON bazar(date);
  CREATE INDEX IF NOT EXISTS idx_bills_month ON common_bills(month);
`;

const globalForDb = globalThis as unknown as { dbReady?: Promise<Client> };

// Opened lazily so `next build` doesn't touch the database
function getDb() {
  globalForDb.dbReady ??= (async () => {
    const db = createDb();
    await db.executeMultiple(SCHEMA);
    return db;
  })().catch((err) => {
    globalForDb.dbReady = undefined;
    throw err;
  });
  return globalForDb.dbReady;
}

// Every statement runs with foreign keys on so deleting a member cascades
const withFk = (stmts: InStatement[]): InStatement[] => ["PRAGMA foreign_keys = ON", ...stmts];

export async function query<T>(sql: string, args: InArgs = []): Promise<T[]> {
  const db = await getDb();
  const rs = await db.execute({ sql, args });
  return rs.rows.map((row) => Object.fromEntries(rs.columns.map((c, i) => [c, row[i]])) as T);
}

export async function queryOne<T>(sql: string, args: InArgs = []): Promise<T | undefined> {
  return (await query<T>(sql, args))[0];
}

export async function run(sql: string, args: InArgs = []) {
  const db = await getDb();
  const [, rs] = await db.batch(withFk([{ sql, args }]), "write");
  return { id: rs.lastInsertRowid !== undefined ? Number(rs.lastInsertRowid) : null, changes: rs.rowsAffected };
}

// Runs several writes atomically
export async function transaction(stmts: InStatement[]) {
  if (stmts.length === 0) return;
  const db = await getDb();
  await db.batch(withFk(stmts), "write");
}

import crypto from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { query, queryOne, run, transaction } from "./db";

export const SESSION_COOKIE = "mm_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type SessionUser = {
  id: number;
  member_id: number;
  name: string;
  phone: string | null;
  email: string | null;
  role: "admin" | "member";
  status: "pending" | "approved";
};

const scrypt = promisify(crypto.scrypt) as (pw: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null) {
  const [algo, saltHex, hashHex] = (stored ?? "").split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

// Accepts 01XXXXXXXXX, +8801XXXXXXXXX, 8801..., with spaces/dashes; returns digits or null
export function normalizePhone(input: string) {
  let p = input.replace(/[\s\-()]/g, "");
  if (p.startsWith("+880")) p = "0" + p.slice(4);
  else if (p.startsWith("880")) p = "0" + p.slice(3);
  else if (p.startsWith("+")) p = p.slice(1);
  return /^\d{10,15}$/.test(p) ? p : null;
}

const sha256 = (text: string) => crypto.createHash("sha256").update(text).digest("hex");

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  await run(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)`, [
    sha256(token),
    userId,
    Date.now() + SESSION_MAX_AGE * 1000,
  ]);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await run(`DELETE FROM sessions WHERE token_hash = ?`, [sha256(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const user = await queryOne<SessionUser>(
    `SELECT u.id, u.member_id, m.name, u.phone, u.email, u.role, u.status
     FROM sessions s JOIN users u ON u.id = s.user_id JOIN members m ON m.id = u.member_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    [sha256(token), Date.now()]
  );
  return user ?? null;
}

// Creates a member + login account together. The very first account becomes an approved admin;
// everyone after that waits for an admin to approve them (their member stays inactive until then).
export async function createAccount(a: {
  name: string;
  phone?: string | null;
  passwordHash?: string | null;
  googleSub?: string | null;
  email?: string | null;
}) {
  const first = `(SELECT COUNT(*) FROM users) = 0`;
  await transaction([
    { sql: `INSERT INTO members (name, phone, active) VALUES (?, ?, CASE WHEN ${first} THEN 1 ELSE 0 END)`, args: [a.name, a.phone ?? null] },
    {
      sql: `INSERT INTO users (member_id, phone, password_hash, google_sub, email, role, status)
            VALUES (last_insert_rowid(), ?, ?, ?, ?,
              CASE WHEN ${first} THEN 'admin' ELSE 'member' END,
              CASE WHEN ${first} THEN 'approved' ELSE 'pending' END)`,
      args: [a.phone ?? null, a.passwordHash ?? null, a.googleSub ?? null, a.email ?? null],
    },
  ]);
  const [user] = await query<{ id: number }>(
    a.googleSub ? `SELECT id FROM users WHERE google_sub = ?` : `SELECT id FROM users WHERE phone = ?`,
    [a.googleSub ?? a.phone ?? null]
  );
  return user.id;
}

const RESET_MAX_AGE = 60 * 60 * 24; // reset links work for 24 hours

// New one-time reset link token for an account; any older link for it stops working
export async function createResetToken(userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  await transaction([
    { sql: `DELETE FROM password_resets WHERE user_id = ?`, args: [userId] },
    { sql: `INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)`, args: [sha256(token), userId, Date.now() + RESET_MAX_AGE * 1000] },
  ]);
  return token;
}

export async function findResetAccount(token: string) {
  return queryOne<{ user_id: number; name: string }>(
    `SELECT r.user_id, m.name FROM password_resets r JOIN users u ON u.id = r.user_id JOIN members m ON m.id = u.member_id
     WHERE r.token_hash = ? AND r.expires_at > ?`,
    [sha256(token), Date.now()]
  );
}

export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

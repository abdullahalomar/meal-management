import { NextResponse } from "next/server";
import { transaction } from "@/lib/db";
import { bad, readJson } from "@/lib/api";
import { createSession, findResetAccount, hashPassword } from "@/lib/auth";

const invalid = () =>
  bad("This reset link is invalid or has expired. Ask an admin for a new one.", "এই লিংকটা ভুল অথবা মেয়াদ শেষ। অ্যাডমিনের কাছে নতুন লিংক চান।");

// Lets the reset page check the link and greet the member before they type a password
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  const account = token ? await findResetAccount(token) : undefined;
  if (!account) return invalid();
  return NextResponse.json({ name: account.name });
}

// Sets the new password, signs out every old session and logs this browser in
export async function POST(req: Request) {
  const body = await readJson<{ token?: string; password?: string }>(req);
  const password = body?.password ?? "";
  if (password.length < 6) return bad("Password must be at least 6 characters", "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে");
  const account = body?.token ? await findResetAccount(body.token) : undefined;
  if (!account) return invalid();

  await transaction([
    { sql: `UPDATE users SET password_hash = ? WHERE id = ?`, args: [await hashPassword(password), account.user_id] },
    { sql: `DELETE FROM password_resets WHERE user_id = ?`, args: [account.user_id] },
    { sql: `DELETE FROM reset_requests WHERE user_id = ?`, args: [account.user_id] },
    { sql: `DELETE FROM sessions WHERE user_id = ?`, args: [account.user_id] },
  ]);
  await createSession(account.user_id);
  return NextResponse.json({ ok: true });
}

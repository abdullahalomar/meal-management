import { NextResponse } from "next/server";
import { queryOne, run } from "@/lib/db";
import { bad, readJson } from "@/lib/api";
import { normalizePhone } from "@/lib/auth";

// Records a "forgot password" request for admins to see. The reply is the same whether or not
// the number has an account, so this can't be used to find out who is registered.
export async function POST(req: Request) {
  const body = await readJson<{ phone?: string }>(req);
  const phone = normalizePhone(body?.phone ?? "");
  if (!phone) return bad("Enter a valid mobile number", "সঠিক মোবাইল নম্বর দিন");
  const user = await queryOne<{ id: number }>(`SELECT id FROM users WHERE phone = ?`, [phone]);
  if (user) {
    await run(
      `INSERT INTO reset_requests (user_id) VALUES (?) ON CONFLICT(user_id) DO UPDATE SET requested_at = datetime('now')`,
      [user.id]
    );
  }
  return NextResponse.json({ ok: true });
}

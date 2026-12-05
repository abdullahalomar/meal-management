import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { bad, readJson } from "@/lib/api";
import { createSession, normalizePhone, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await readJson<{ phone?: string; password?: string }>(req);
  const phone = normalizePhone(body?.phone ?? "");
  const user = phone
    ? await queryOne<{ id: number; password_hash: string | null }>(`SELECT id, password_hash FROM users WHERE phone = ?`, [phone])
    : undefined;

  if (!user || !(await verifyPassword(body?.password ?? "", user.password_hash))) {
    // slow down password guessing
    await new Promise((r) => setTimeout(r, 1000));
    return bad("Wrong mobile number or password", "মোবাইল নম্বর অথবা পাসওয়ার্ড ভুল", 401);
  }
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}

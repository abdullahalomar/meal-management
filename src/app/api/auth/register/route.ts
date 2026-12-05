import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { bad, readJson } from "@/lib/api";
import { createAccount, createSession, hashPassword, normalizePhone } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await readJson<{ name?: string; phone?: string; password?: string }>(req);
  const name = body?.name?.trim();
  const phone = normalizePhone(body?.phone ?? "");
  const password = body?.password ?? "";
  if (!name) return bad("Enter your name", "আপনার নাম দিন");
  if (!phone) return bad("Enter a valid mobile number", "সঠিক মোবাইল নম্বর দিন");
  if (password.length < 6) return bad("Password must be at least 6 characters", "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে");

  if (await queryOne(`SELECT id FROM users WHERE phone = ?`, [phone])) {
    return bad("An account with this number already exists. Please log in.", "এই নম্বর দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। লগইন করুন।", 409);
  }
  const userId = await createAccount({ name, phone, passwordHash: await hashPassword(password) });
  await createSession(userId);
  return NextResponse.json({ ok: true }, { status: 201 });
}

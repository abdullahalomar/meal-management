import { NextResponse } from "next/server";
import { query, run } from "@/lib/db";
import { bad, guard, readJson } from "@/lib/api";

export async function GET() {
  const { denied } = await guard();
  if (denied) return denied;
  const members = await query(
    `SELECT m.id, m.name, m.phone, m.active, m.created_at,
       u.id AS user_id, u.role, u.status, u.email,
       u.google_sub IS NOT NULL AS has_google, u.password_hash IS NOT NULL AS has_password,
       EXISTS(SELECT 1 FROM reset_requests r WHERE r.user_id = u.id) AS reset_requested
     FROM members m LEFT JOIN users u ON u.member_id = m.id
     ORDER BY m.active DESC, m.name COLLATE NOCASE`
  );
  return NextResponse.json(members);
}

// Admin can add a member who has no login (e.g. someone without a phone)
export async function POST(req: Request) {
  const { denied } = await guard({ admin: true });
  if (denied) return denied;
  const body = await readJson<{ name?: string; phone?: string }>(req);
  const name = body?.name?.trim();
  if (!name) return bad("Enter the member's name", "মেম্বারের নাম দিন");
  const { id } = await run(`INSERT INTO members (name, phone) VALUES (?, ?)`, [name, body?.phone?.trim() || null]);
  return NextResponse.json({ id }, { status: 201 });
}

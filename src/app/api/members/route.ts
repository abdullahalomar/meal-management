import { NextResponse } from "next/server";
import { query, run } from "@/lib/db";
import { bad, guard, readJson } from "@/lib/api";

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  const members = await query(
    `SELECT id, name, phone, active, created_at FROM members ORDER BY active DESC, name COLLATE NOCASE`
  );
  return NextResponse.json(members);
}

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const body = await readJson<{ name?: string; phone?: string }>(req);
  const name = body?.name?.trim();
  if (!name) return bad("মেম্বারের নাম দিন");
  const { id } = await run(`INSERT INTO members (name, phone) VALUES (?, ?)`, [name, body?.phone?.trim() || null]);
  return NextResponse.json({ id }, { status: 201 });
}

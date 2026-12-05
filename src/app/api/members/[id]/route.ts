import { NextResponse } from "next/server";
import { queryOne, run } from "@/lib/db";
import { bad, guard, readJson } from "@/lib/api";

// Only the admin can rename members or switch them active/inactive
export async function PATCH(req: Request, ctx: RouteContext<"/api/members/[id]">) {
  const { denied } = await guard({ admin: true });
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = await readJson<{ name?: string; phone?: string; active?: boolean }>(req);
  if (!body) return bad("Invalid data", "ভুল ডাটা");
  const existing = await queryOne<{ name: string; phone: string | null; active: number }>(
    `SELECT name, phone, active FROM members WHERE id = ?`,
    [id]
  );
  if (!existing) return bad("Member not found", "মেম্বার পাওয়া যায়নি", 404);

  const name = body.name !== undefined ? body.name.trim() : existing.name;
  if (!name) return bad("Enter the member's name", "মেম্বারের নাম দিন");
  const phone = body.phone !== undefined ? body.phone.trim() || null : existing.phone;
  const active = body.active !== undefined ? (body.active ? 1 : 0) : existing.active;

  await run(`UPDATE members SET name = ?, phone = ?, active = ? WHERE id = ?`, [name, phone, active, id]);
  return NextResponse.json({ ok: true });
}

// Deletes the member, their login account and all their meals/deposits
export async function DELETE(_req: Request, ctx: RouteContext<"/api/members/[id]">) {
  const { user, denied } = await guard({ admin: true });
  if (denied) return denied;
  const { id } = await ctx.params;
  if (Number(id) === user.member_id) return bad("You can't delete yourself", "নিজেকে মুছে ফেলা যাবে না");
  await run(`DELETE FROM members WHERE id = ?`, [id]);
  return NextResponse.json({ ok: true });
}

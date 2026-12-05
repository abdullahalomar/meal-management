import { NextResponse } from "next/server";
import { run } from "@/lib/db";
import { guard } from "@/lib/api";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/bazar/[id]">) {
  const { denied } = await guard();
  if (denied) return denied;
  const { id } = await ctx.params;
  await run(`DELETE FROM bazar WHERE id = ?`, [id]);
  return NextResponse.json({ ok: true });
}

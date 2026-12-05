import { NextResponse } from "next/server";
import { run } from "@/lib/db";
import { bad, guard, readJson, toAmount } from "@/lib/api";

export async function PATCH(req: Request, ctx: RouteContext<"/api/bills/[id]">) {
  const { denied } = await guard();
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = await readJson<{ name?: string; amount?: number }>(req);
  const name = body?.name?.trim();
  const amount = toAmount(body?.amount);
  if (!name) return bad("Enter the bill name", "বিলের নাম দিন");
  if (!amount) return bad("Enter a valid amount", "সঠিক টাকার পরিমাণ দিন");
  await run(`UPDATE common_bills SET name = ?, amount = ? WHERE id = ?`, [name, amount, id]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/bills/[id]">) {
  const { denied } = await guard();
  if (denied) return denied;
  const { id } = await ctx.params;
  await run(`DELETE FROM common_bills WHERE id = ?`, [id]);
  return NextResponse.json({ ok: true });
}

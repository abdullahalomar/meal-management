import { NextResponse, type NextRequest } from "next/server";
import { query, run, transaction } from "@/lib/db";
import { bad, guard, readJson, toAmount } from "@/lib/api";
import { isMonth } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const { denied } = await guard();
  if (denied) return denied;
  const month = req.nextUrl.searchParams.get("month");
  if (!isMonth(month)) return bad("Month is required", "month দিন");
  return NextResponse.json(await query(`SELECT id, month, name, amount FROM common_bills WHERE month = ? ORDER BY id`, [month]));
}

// { month, name, amount } adds one bill; { month, copyFrom } copies all bills from another month
export async function POST(req: Request) {
  const { denied } = await guard();
  if (denied) return denied;
  const body = await readJson<{ month?: string; name?: string; amount?: number; copyFrom?: string }>(req);
  if (!isMonth(body?.month ?? null)) return bad("Month is required", "মাস দিন");
  const month = body!.month!;

  if (body!.copyFrom) {
    if (!isMonth(body!.copyFrom)) return bad("Invalid month", "ভুল মাস");
    const src = await query<{ name: string; amount: number }>(`SELECT name, amount FROM common_bills WHERE month = ?`, [
      body!.copyFrom,
    ]);
    if (src.length === 0) return bad("There are no bills in the previous month", "আগের মাসে কোনো বিল নেই");
    await transaction(
      src.map((b) => ({ sql: `INSERT INTO common_bills (month, name, amount) VALUES (?, ?, ?)`, args: [month, b.name, b.amount] }))
    );
    return NextResponse.json({ copied: src.length }, { status: 201 });
  }

  const name = body!.name?.trim();
  const amount = toAmount(body!.amount);
  if (!name) return bad("Enter the bill name", "বিলের নাম দিন");
  if (!amount) return bad("Enter a valid amount", "সঠিক টাকার পরিমাণ দিন");
  const { id } = await run(`INSERT INTO common_bills (month, name, amount) VALUES (?, ?, ?)`, [month, name, amount]);
  return NextResponse.json({ id }, { status: 201 });
}

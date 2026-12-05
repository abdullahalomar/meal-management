import { NextResponse, type NextRequest } from "next/server";
import { query, run } from "@/lib/db";
import { bad, guard, readJson, toAmount } from "@/lib/api";
import { isDate, isMonth, monthRange } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const { denied } = await guard();
  if (denied) return denied;
  const month = req.nextUrl.searchParams.get("month");
  if (!isMonth(month)) return bad("Month is required", "month দিন");
  const { start, end } = monthRange(month);
  return NextResponse.json(
    await query(
      `SELECT d.id, d.member_id, m.name AS member_name, d.date, d.amount, d.note
       FROM deposits d JOIN members m ON m.id = d.member_id
       WHERE d.date BETWEEN ? AND ? ORDER BY d.date DESC, d.id DESC`,
      [start, end]
    )
  );
}

export async function POST(req: Request) {
  const { denied } = await guard();
  if (denied) return denied;
  const body = await readJson<{ member_id?: number; date?: string; amount?: number; note?: string }>(req);
  const amount = toAmount(body?.amount);
  if (!body?.member_id) return bad("Select a member", "মেম্বার সিলেক্ট করুন");
  if (!isDate(body.date ?? null)) return bad("Date is required", "তারিখ দিন");
  if (!amount) return bad("Enter a valid amount", "সঠিক টাকার পরিমাণ দিন");
  const { id } = await run(`INSERT INTO deposits (member_id, date, amount, note) VALUES (?, ?, ?, ?)`, [
    body.member_id,
    body.date!,
    amount,
    body.note?.trim() || null,
  ]);
  return NextResponse.json({ id }, { status: 201 });
}

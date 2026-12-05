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
      `SELECT b.id, b.date, b.amount, b.description, b.member_id, m.name AS member_name
       FROM bazar b LEFT JOIN members m ON m.id = b.member_id
       WHERE b.date BETWEEN ? AND ? ORDER BY b.date DESC, b.id DESC`,
      [start, end]
    )
  );
}

export async function POST(req: Request) {
  const { denied } = await guard();
  if (denied) return denied;
  const body = await readJson<{ date?: string; amount?: number; description?: string; member_id?: number | null }>(req);
  const amount = toAmount(body?.amount);
  if (!isDate(body?.date ?? null)) return bad("Date is required", "তারিখ দিন");
  if (!amount) return bad("Enter a valid amount", "সঠিক টাকার পরিমাণ দিন");
  const { id } = await run(`INSERT INTO bazar (date, amount, description, member_id) VALUES (?, ?, ?, ?)`, [
    body!.date!,
    amount,
    body!.description?.trim() || null,
    body!.member_id || null,
  ]);
  return NextResponse.json({ id }, { status: 201 });
}

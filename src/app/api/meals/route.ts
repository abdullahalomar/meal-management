import { NextResponse, type NextRequest } from "next/server";
import { query, transaction } from "@/lib/db";
import { bad, guard, readJson } from "@/lib/api";
import { isDate, isMonth, monthRange } from "@/lib/constants";

// ?date=YYYY-MM-DD -> entries for one day, ?month=YYYY-MM -> all entries of the month
export async function GET(req: NextRequest) {
  const { denied } = await guard();
  if (denied) return denied;
  const date = req.nextUrl.searchParams.get("date");
  const month = req.nextUrl.searchParams.get("month");
  if (isDate(date)) {
    return NextResponse.json(
      await query(`SELECT member_id, date, breakfast, lunch, dinner FROM meals WHERE date = ?`, [date])
    );
  }
  if (isMonth(month)) {
    const { start, end } = monthRange(month);
    return NextResponse.json(
      await query(`SELECT member_id, date, breakfast, lunch, dinner FROM meals WHERE date BETWEEN ? AND ?`, [start, end])
    );
  }
  return bad("Date or month is required", "date অথবা month দিন");
}

type Entry = { member_id: number; breakfast: boolean | number; lunch: boolean | number; dinner: boolean | number };

// Saves all members' meals for one date
export async function PUT(req: Request) {
  const { denied } = await guard();
  if (denied) return denied;
  const body = await readJson<{ date?: string; entries?: Entry[] }>(req);
  if (!body || !isDate(body.date ?? null) || !Array.isArray(body.entries)) return bad("Invalid data", "ভুল ডাটা");
  const date = body.date!;

  await transaction(
    body.entries.map((e) => {
      const b = e.breakfast ? 1 : 0;
      const l = e.lunch ? 1 : 0;
      const d = e.dinner ? 1 : 0;
      return b + l + d === 0
        ? { sql: `DELETE FROM meals WHERE member_id = ? AND date = ?`, args: [e.member_id, date] }
        : {
            sql: `INSERT INTO meals (member_id, date, breakfast, lunch, dinner) VALUES (?, ?, ?, ?, ?)
                  ON CONFLICT(member_id, date) DO UPDATE SET breakfast = excluded.breakfast, lunch = excluded.lunch, dinner = excluded.dinner`,
            args: [e.member_id, date, b, l, d],
          };
    })
  );

  return NextResponse.json({ ok: true });
}

import { NextResponse, type NextRequest } from "next/server";
import { bad, guard } from "@/lib/api";
import { isMonth } from "@/lib/constants";
import { buildMonthReport } from "@/lib/report";

export async function GET(req: NextRequest) {
  const { denied } = await guard();
  if (denied) return denied;
  const month = req.nextUrl.searchParams.get("month");
  if (!isMonth(month)) return bad("Month is required", "month দিন");
  return NextResponse.json(await buildMonthReport(month));
}

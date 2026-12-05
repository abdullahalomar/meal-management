import { NextResponse } from "next/server";
import { bad } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

// Current account, including pending ones (so the app can show the waiting screen)
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return bad("Please log in", "লগইন করুন", 401);
  return NextResponse.json(user);
}

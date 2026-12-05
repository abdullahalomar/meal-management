import { NextResponse } from "next/server";
import { bad, readJson } from "@/lib/api";
import { SESSION_COOKIE, SESSION_MAX_AGE, authEnabled, checkPassword, sessionToken } from "@/lib/auth";

export async function POST(req: Request) {
  if (!authEnabled()) return NextResponse.json({ ok: true });
  const body = await readJson<{ password?: string }>(req);
  if (!(await checkPassword(body?.password ?? ""))) {
    // slow down password guessing
    await new Promise((r) => setTimeout(r, 1000));
    return bad("পাসওয়ার্ড ভুল হয়েছে", 401);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await sessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}

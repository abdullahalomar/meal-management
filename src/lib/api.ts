import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, isValidSession } from "./auth";

export function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

// Checked in every handler in addition to proxy.ts
export async function guard() {
  const jar = await cookies();
  if (await isValidSession(jar.get(SESSION_COOKIE)?.value)) return null;
  return bad("লগইন করুন", 401);
}

export async function readJson<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export function toAmount(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

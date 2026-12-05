import { NextResponse } from "next/server";
import { getCurrentUser, type SessionUser } from "./auth";

export function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

type Guarded = { user: SessionUser; denied: null } | { user: SessionUser | null; denied: NextResponse };

// Checked in every handler in addition to proxy.ts: logged in, approved, and admin when asked
export async function guard(opts: { admin?: boolean } = {}): Promise<Guarded> {
  const user = await getCurrentUser();
  if (!user) return { user, denied: bad("লগইন করুন", 401) };
  if (user.status !== "approved") {
    return { user, denied: NextResponse.json({ error: "অ্যাডমিনের অনুমোদনের অপেক্ষায়", code: "pending" }, { status: 403 }) };
  }
  if (opts.admin && user.role !== "admin") return { user, denied: bad("শুধু অ্যাডমিন এটা করতে পারবে", 403) };
  return { user, denied: null };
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

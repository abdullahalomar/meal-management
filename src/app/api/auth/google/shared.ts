import type { NextRequest } from "next/server";

export const OAUTH_COOKIE = "mm_oauth";

// APP_URL can pin the public address if the request origin isn't the one registered with Google
export function googleRedirectUri(req: NextRequest) {
  const base = process.env.APP_URL?.replace(/\/$/, "") ?? req.nextUrl.origin;
  return `${base}/api/auth/google/callback`;
}

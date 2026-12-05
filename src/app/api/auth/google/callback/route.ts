import { NextResponse, type NextRequest } from "next/server";
import { queryOne, run } from "@/lib/db";
import { createAccount, createSession, googleEnabled } from "@/lib/auth";
import { googleRedirectUri, OAUTH_COOKIE } from "../shared";

type GoogleClaims = { sub: string; email?: string; email_verified?: boolean; name?: string; aud: string; iss: string; exp: number };

export async function GET(req: NextRequest) {
  const fail = (code: string) => {
    const res = NextResponse.redirect(new URL(`/login?error=${code}`, req.url));
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
    return res;
  };
  if (!googleEnabled()) return fail("google_off");

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const [savedState, verifier] = (req.cookies.get(OAUTH_COOKIE)?.value ?? "").split(".");
  if (!code || !state || !savedState || state !== savedState || !verifier) return fail("google_failed");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(req),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });
  if (!tokenRes.ok) return fail("google_failed");
  const { id_token } = (await tokenRes.json()) as { id_token?: string };
  if (!id_token) return fail("google_failed");

  // The ID token came straight from Google's token endpoint over TLS, so its claims can be read directly
  const claims = JSON.parse(Buffer.from(id_token.split(".")[1], "base64url").toString()) as GoogleClaims;
  if (
    claims.aud !== process.env.GOOGLE_CLIENT_ID ||
    !["accounts.google.com", "https://accounts.google.com"].includes(claims.iss) ||
    claims.exp * 1000 < Date.now()
  ) {
    return fail("google_failed");
  }

  let user = await queryOne<{ id: number }>(`SELECT id FROM users WHERE google_sub = ?`, [claims.sub]);
  if (user) {
    await run(`UPDATE users SET email = ? WHERE id = ?`, [claims.email ?? null, user.id]);
  } else {
    const name = claims.name?.trim() || claims.email?.split("@")[0] || "নতুন মেম্বার";
    user = { id: await createAccount({ name, googleSub: claims.sub, email: claims.email ?? null }) };
  }

  await createSession(user.id);
  const res = NextResponse.redirect(new URL("/", req.url));
  res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
  return res;
}

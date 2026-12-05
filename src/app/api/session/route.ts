import { NextResponse, connection } from "next/server";
import { authEnabled } from "@/lib/auth";

// Lets the client know whether to show the logout button (proxy.ts already ensures the session is valid)
export async function GET() {
  // read the env at request time, not at build time
  await connection();
  return NextResponse.json({ authEnabled: authEnabled() });
}

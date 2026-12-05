import { NextResponse, connection } from "next/server";
import { googleEnabled } from "@/lib/auth";

export async function GET() {
  // read the env at request time, not at build time
  await connection();
  return NextResponse.json({ google: googleEnabled() });
}

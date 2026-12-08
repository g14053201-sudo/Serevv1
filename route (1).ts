import { NextResponse } from "next/server";
import { getServerStatus } from "@/lib/status";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const force = new URL(req.url).searchParams.get("force") === "1";
  const status = await getServerStatus(force);
  return NextResponse.json(status, { headers: { "Cache-Control": "no-store" } });
}

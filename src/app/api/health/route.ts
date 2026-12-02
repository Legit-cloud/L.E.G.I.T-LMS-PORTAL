import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * UptimeRobot target: touches the DB so the free-tier project never pauses.
 * Add ?t=1 to also measure the server-to-database round trip (three small queries, in milliseconds).
 */
export async function GET(req: Request) {
  try {
    const svc = createServiceClient();
    const ping = async () => { const t = performance.now(); const { error } = await svc.from("quizzes").select("id").limit(1); if (error) throw error; return Math.round(performance.now() - t); };
    const first = await ping();
    if (new URL(req.url).searchParams.get("t") !== "1") return NextResponse.json({ ok: true });
    const second = await ping(), third = await ping();
    return NextResponse.json({ ok: true, region: process.env.VERCEL_REGION ?? null, db_round_trips_ms: { first_includes_connection_setup: first, second, third } });
  } catch (e) {
    console.error("health check failed", e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}

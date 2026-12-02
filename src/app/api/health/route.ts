import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** UptimeRobot target: touches the DB so the free-tier project never pauses. */
export async function GET() {
  try {
    const { error } = await createServiceClient().from("quizzes").select("id", { head: true, count: "exact" });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("health check failed", e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}

import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getActor, logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const title = String(body.title ?? "").trim();
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  const minutes = Number(body.time_limit_minutes);
  const { data, error } = await createServiceClient()
    .from("quizzes")
    .insert({
      title,
      description: String(body.description ?? ""),
      time_limit_minutes: Number.isFinite(minutes) && minutes > 0 ? Math.floor(minutes) : 60,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  logAudit(actor, { action: "quiz.create", summary: `Created exam “${data.title}”`, target_type: "quiz", target_id: data.id, target_label: data.title });
  return NextResponse.json(data, { status: 201 });
}

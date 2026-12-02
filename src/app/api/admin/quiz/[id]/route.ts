import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getActor, logAudit } from "@/lib/audit";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const update: Record<string, unknown> = {};
  if (typeof body.is_active === "boolean") update.is_active = body.is_active;
  if (typeof body.title === "string" && body.title.trim()) update.title = body.title.trim();
  if (typeof body.description === "string") update.description = body.description;
  if (typeof body.shuffle_questions === "boolean") update.shuffle_questions = body.shuffle_questions;
  if (typeof body.shuffle_options === "boolean") update.shuffle_options = body.shuffle_options;
  if (typeof body.require_fullscreen === "boolean") update.require_fullscreen = body.require_fullscreen;
  if ("question_limit" in body && (body.question_limit === null || (Number.isInteger(body.question_limit) && body.question_limit >= 1 && body.question_limit <= 2000))) update.question_limit = body.question_limit;
  if (Number.isInteger(body.max_violations) && body.max_violations >= 0 && body.max_violations <= 50) update.max_violations = body.max_violations;
  if (Number.isFinite(Number(body.time_limit_minutes)) && Number(body.time_limit_minutes) > 0)
    update.time_limit_minutes = Math.floor(Number(body.time_limit_minutes));
  if (!Object.keys(update).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  const { data, error } = await createServiceClient().from("quizzes").update(update).eq("id", params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const only = Object.keys(update);
  const activation = only.length === 1 && only[0] === "is_active";
  logAudit(actor, {
    action: activation ? (update.is_active ? "quiz.activate" : "quiz.deactivate") : "quiz.update",
    summary: activation ? `${update.is_active ? "Activated" : "Deactivated"} exam “${data.title}”` : `Changed settings of “${data.title}” (${only.join(", ")})`,
    target_type: "quiz", target_id: data.id, target_label: data.title, details: activation ? {} : { changed: update },
  });
  return NextResponse.json(data);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const svc = createServiceClient();
  const { data: q } = await svc.from("quizzes").select("title").eq("id", params.id).maybeSingle();
  const { error } = await svc.from("quizzes").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  logAudit(actor, { action: "quiz.delete", summary: `Deleted exam “${q?.title ?? params.id}”`, target_type: "quiz", target_id: params.id, target_label: q?.title });
  return NextResponse.json({ ok: true });
}

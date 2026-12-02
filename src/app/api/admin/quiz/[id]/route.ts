import { NextResponse } from "next/server";
import { createServiceClient, getAdminUser } from "@/lib/supabase/server";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await getAdminUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const update: Record<string, unknown> = {};
  if (typeof body.is_active === "boolean") update.is_active = body.is_active;
  if (typeof body.title === "string" && body.title.trim()) update.title = body.title.trim();
  if (typeof body.description === "string") update.description = body.description;
  if (typeof body.shuffle_questions === "boolean") update.shuffle_questions = body.shuffle_questions;
  if (typeof body.shuffle_options === "boolean") update.shuffle_options = body.shuffle_options;
  if (typeof body.require_fullscreen === "boolean") update.require_fullscreen = body.require_fullscreen;
  if (Number.isInteger(body.max_violations) && body.max_violations >= 0 && body.max_violations <= 50) update.max_violations = body.max_violations;
  if (Number.isFinite(Number(body.time_limit_minutes)) && Number(body.time_limit_minutes) > 0)
    update.time_limit_minutes = Math.floor(Number(body.time_limit_minutes));
  if (!Object.keys(update).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  const { data, error } = await createServiceClient().from("quizzes").update(update).eq("id", params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!(await getAdminUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { error } = await createServiceClient().from("quizzes").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

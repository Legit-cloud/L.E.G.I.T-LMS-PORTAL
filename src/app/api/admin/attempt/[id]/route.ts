import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getActor, logAudit } from "@/lib/audit";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const svc = createServiceClient();
  const { data: a } = await svc.from("attempts").select("student_name,reg_number,total_score,max_score,quizzes(title)").eq("id", params.id).maybeSingle();
  const { error } = await svc.from("attempts").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const title = (a as { quizzes?: { title?: string } | null } | null)?.quizzes?.title;
  logAudit(actor, {
    action: "attempt.delete",
    summary: a ? `Deleted ${a.student_name}'s attempt (${a.total_score}/${a.max_score}) on “${title ?? "an exam"}” so they can retake it` : "Deleted an attempt",
    target_type: "attempt", target_id: params.id, target_label: a?.student_name, details: a ? { reg_number: a.reg_number } : {},
  });
  return NextResponse.json({ ok: true });
}

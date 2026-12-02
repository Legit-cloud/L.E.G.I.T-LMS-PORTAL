import { NextResponse } from "next/server";
import { getActor, logAudit } from "@/lib/audit";

const ALLOWED = new Set(["quiz.content", "quiz.import", "student.add", "student.bulk_add", "student.update", "student.delete"]);
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : undefined);

/** Browser-side admin actions (builder saves, student edits) report here; the server attaches who did it. */
export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!ALLOWED.has(b.action) || typeof b.summary !== "string") return NextResponse.json({ error: "Bad request" }, { status: 400 });
  logAudit(actor, {
    action: b.action, summary: b.summary.slice(0, 300),
    target_type: clip(b.target_type, 40), target_id: clip(b.target_id, 80), target_label: clip(b.target_label, 120),
    details: b.details && typeof b.details === "object" ? JSON.parse(JSON.stringify(b.details).slice(0, 2000)) : {},
  });
  return NextResponse.json({ ok: true });
}

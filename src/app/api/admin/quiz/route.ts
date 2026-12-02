import { NextResponse } from "next/server";
import { createServiceClient, getAdminUser } from "@/lib/supabase/server";

export async function POST(req: Request) {
  if (!(await getAdminUser())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
  return NextResponse.json(data, { status: 201 });
}

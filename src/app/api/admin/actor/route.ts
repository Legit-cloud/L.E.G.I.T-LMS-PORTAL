import { NextResponse, type NextRequest } from "next/server";
import { ACTOR_COOKIE, cleanName, getActor, logAudit } from "@/lib/audit";
import { getAdminUser } from "@/lib/supabase/server";

/** "Who is using the account?" Sets the team member's name for this browser. */
export async function POST(req: NextRequest) {
  const user = await getAdminUser();
  if (!user) return NextResponse.redirect(new URL("/admin/login", req.url), 303);
  const form = await req.formData();
  const name = cleanName(String(form.get("name") ?? ""));
  const next = String(form.get("next") ?? "/admin");
  const target = next.startsWith("/admin") && !next.startsWith("//") && next !== "/admin/who" ? next : "/admin";
  if (!name) return NextResponse.redirect(new URL(`/admin/who?error=1&next=${encodeURIComponent(target)}`, req.url), 303);

  const before = await getActor();
  const res = NextResponse.redirect(new URL(target, req.url), 303);
  res.cookies.set(ACTOR_COOKIE, encodeURIComponent(name), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
  if (before && before.name !== "Unknown" && before.name !== name) logAudit({ email: user.email, name }, { action: "auth.switch", summary: `Took over from ${before.name}` });
  return res;
}

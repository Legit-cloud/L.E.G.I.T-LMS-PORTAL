import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { waitUntil } from "@vercel/functions";
import { NextResponse, type NextRequest } from "next/server";
import { ACTOR_COOKIE, logAudit, readActorName } from "@/lib/audit";

/**
 * Instant sign-out: the cookies are cleared in the response right away, and the server-side revoke runs in the
 * background. Only THIS session is revoked (scope "local"), so teammates sharing the account stay signed in.
 */
export async function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/admin/login", req.url), 303);
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => req.cookies.getAll(), setAll: () => {} },
  });

  const { data } = await supabase.auth.getSession(); // reads the cookie, no network call
  const email = data.session?.user.email;
  const name = readActorName(req.cookies.get(ACTOR_COOKIE)?.value);
  if (email) logAudit({ email, name: name || "Unknown" }, { action: "auth.signout", summary: "Signed out" });
  waitUntil(supabase.auth.signOut({ scope: "local" }).then(() => {}, () => {}));

  req.cookies.getAll().forEach(({ name: n }) => { if (n.startsWith("sb-") || n === ACTOR_COOKIE) res.cookies.set(n, "", { path: "/", maxAge: 0 }); });
  return res;
}

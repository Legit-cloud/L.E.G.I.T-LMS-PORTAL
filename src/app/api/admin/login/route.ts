import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Plain form POST: one round trip to Supabase, then a redirect. Works without any client-side JavaScript. */
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const back = (q: string) => NextResponse.redirect(new URL(`/admin/login?${q}`, req.url), 303);
  if (!email || !password) return back("error=missing");

  const res = NextResponse.redirect(new URL("/admin", req.url), 303);
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
    },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? back("error=invalid") : res;
}

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_EMAIL_HEADER } from "@/lib/adminHeader";

export async function middleware(request: NextRequest) {
  // Never trust this header from the outside: drop it, then set it only after the session is verified.
  const headers = new Headers(request.headers);
  headers.delete(ADMIN_EMAIL_HEADER);
  const path = request.nextUrl.pathname;
  const isLogin = path === "/admin/login";

  let response = NextResponse.next({ request: { headers } });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: { headers } });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Verifies the session token. With Supabase's asymmetric signing keys this is checked locally (no network call);
  // otherwise it falls back to asking the auth server. Either way a forged cookie is rejected.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const user = claims ? { email: (claims.email as string | undefined) ?? "" } : null;

  if (!user && !isLogin) return NextResponse.redirect(new URL("/admin/login", request.url));
  if (user && isLogin) return NextResponse.redirect(new URL("/admin", request.url));
  if (user) {
    headers.set(ADMIN_EMAIL_HEADER, user.email || "admin");
    const cookies = response.cookies.getAll();
    response = NextResponse.next({ request: { headers } });
    cookies.forEach((c) => response.cookies.set(c));
  }
  return response;
}

export const config = { matcher: ["/admin/:path*"] };

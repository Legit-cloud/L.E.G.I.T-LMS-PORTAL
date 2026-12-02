import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_EMAIL_HEADER, ADMIN_NAME_HEADER } from "@/lib/adminHeader";

const ACTOR_COOKIE = "legit_actor";

export async function middleware(request: NextRequest) {
  // Never trust these headers from the outside: drop them, then set them only after the session is verified.
  const headers = new Headers(request.headers);
  headers.delete(ADMIN_EMAIL_HEADER);
  headers.delete(ADMIN_NAME_HEADER);
  const path = request.nextUrl.pathname;
  const isLogin = path === "/admin/login";
  const isWho = path === "/admin/who";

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

  if (!claims) return isLogin ? response : NextResponse.redirect(new URL("/admin/login", request.url));
  if (isLogin) return NextResponse.redirect(new URL("/admin", request.url));

  // Several teammates can share one account, so each says who they are. Without a name, ask for it first.
  const actor = request.cookies.get(ACTOR_COOKIE)?.value;
  if (!actor && !isWho) {
    const url = new URL("/admin/who", request.url);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  headers.set(ADMIN_EMAIL_HEADER, (claims.email as string | undefined) || "admin");
  if (actor) headers.set(ADMIN_NAME_HEADER, actor);
  const cookies = response.cookies.getAll();
  response = NextResponse.next({ request: { headers } });
  cookies.forEach((c) => response.cookies.set(c));
  return response;
}

export const config = { matcher: ["/admin/:path*"] };

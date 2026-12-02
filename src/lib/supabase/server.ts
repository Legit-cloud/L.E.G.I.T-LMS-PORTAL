import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

/** Session-aware client for server components / route handlers (anon key + user cookie). */
export function createServerSupabase() {
  const cookieStore = cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          /* called from a server component; the middleware refreshes the session */
        }
      },
    },
  });
}

/** Service-role client. Server-only. Bypasses RLS. */
export function createServiceClient() {
  return createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}

/** The signed-in admin account ({ email }) or null. The token is verified, not just read. */
export async function getAdminUser() {
  const { data } = await createServerSupabase().auth.getClaims();
  const email = data?.claims?.email as string | undefined;
  return data?.claims ? { email: email ?? "" } : null;
}

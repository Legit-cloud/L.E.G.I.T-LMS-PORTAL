/** Minimal PostgREST client for the student pages. Replaces the full supabase-js library (about 50 kB) on those pages. */
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export type Result<T> = { data: T | null; error: { message: string } | null };

async function call<T>(path: string, init: RequestInit = {}): Promise<Result<T>> {
  try {
    const res = await fetch(`${URL_}/rest/v1/${path}`, {
      ...init,
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...init.headers },
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) return { data: null, error: { message: json?.message ?? res.statusText } };
    return { data: json as T, error: null };
  } catch (e) {
    return { data: null, error: { message: e instanceof Error ? e.message : "Network error" } };
  }
}

export const rpc = <T = unknown>(fn: string, args: Record<string, unknown>) => call<T>(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });

export async function getActiveQuiz<T>(id: string): Promise<T | null> {
  const { data } = await call<T[]>(`quizzes?select=id,title,description,time_limit_minutes,max_violations,require_fullscreen&id=eq.${encodeURIComponent(id)}&is_active=eq.true&limit=1`);
  return data?.[0] ?? null;
}

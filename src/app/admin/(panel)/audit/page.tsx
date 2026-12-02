import type { Metadata } from "next";
import Link from "next/link";
import { ClockCounterClockwise, Database } from "@phosphor-icons/react/dist/ssr";
import { createServerSupabase } from "@/lib/supabase/server";
import { dayKey, dayLabel, formatDateTime, formatTime, timeAgo } from "@/lib/time";
import { EmptyActivity } from "@/components/illustrations";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Activity" };

type Row = { id: number; at: string; actor_name: string; actor_email: string; action: string; summary: string; target_label: string | null };

const TYPES = [
  { key: "", label: "Everything" },
  { key: "quiz", label: "Exams" },
  { key: "student", label: "Students" },
  { key: "attempt", label: "Results" },
  { key: "auth", label: "Sign-ins" },
];
const CATEGORY: Record<string, { label: string; cls: string }> = {
  quiz: { label: "Exam", cls: "bg-tint-blue text-primary" },
  student: { label: "Student", cls: "bg-tint-violet text-violet-700" },
  attempt: { label: "Result", cls: "bg-tint-amber text-amber-700" },
  auth: { label: "Sign-in", cls: "bg-n100 text-n700" },
};
const AVATARS = ["bg-primary", "bg-teal", "bg-violet-600", "bg-amber-600", "bg-rose-600", "bg-sky-600"];
const avatar = (name: string) => AVATARS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATARS.length];

export default async function AuditPage({ searchParams }: { searchParams: { actor?: string; type?: string } }) {
  const supabase = createServerSupabase();
  const actorFilter = searchParams.actor?.slice(0, 40);
  const type = TYPES.some((t) => t.key === searchParams.type) ? searchParams.type ?? "" : "";

  let query = supabase.from("audit_log").select("id,at,actor_name,actor_email,action,summary,target_label").order("at", { ascending: false }).limit(200);
  if (actorFilter) query = query.eq("actor_name", actorFilter);
  if (type) query = query.like("action", `${type}.%`);
  const [{ data, error }, { data: names }] = await Promise.all([
    query,
    supabase.from("audit_log").select("actor_name").order("at", { ascending: false }).limit(300),
  ]);

  const missingTable = !!error && /audit_log|PGRST205|42P01/i.test(`${error.code} ${error.message}`);
  const rows = (data ?? []) as Row[];
  const people = Array.from(new Set((names ?? []).map((n) => n.actor_name as string)));
  const href = (p: { actor?: string; type?: string }) => {
    const q = new URLSearchParams();
    const a = p.actor ?? actorFilter, t = p.type ?? type;
    if (a) q.set("actor", a);
    if (t) q.set("type", t);
    return `/admin/audit${q.size ? `?${q}` : ""}`;
  };
  const chip = (active: boolean) => `rounded-full px-3.5 py-1.5 text-sm font-medium transition ${active ? "bg-n900 text-white" : "bg-white text-n700 ring-1 ring-n300 hover:bg-n100"}`;

  const groups: { label: string; items: Row[] }[] = [];
  rows.forEach((r) => {
    const d = new Date(r.at), label = dayLabel(d);
    const last = groups[groups.length - 1];
    if (last && last.label === label && dayKey(new Date(last.items[0].at)) === dayKey(d)) last.items.push(r);
    else groups.push({ label, items: [r] });
  });

  return (
    <div>
      <p className="eyebrow">Team</p>
      <h1 className="mt-1 text-3xl">Activity</h1>
      <p className="mt-1">Who did what. Each person enters their name when they sign in, so you can tell teammates apart even on a shared account.</p>

      {missingTable ? (
        <div className="card mt-6 p-6 sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-tint-amber text-amber-600"><Database size={26} weight="duotone" /></span>
          <h2 className="mt-4">One-time setup needed</h2>
          <p className="mt-1 text-sm">The activity log table has not been created in Supabase yet. Open Supabase, go to SQL Editor, paste the contents of <code className="font-mono text-[13px]">supabase/migrations/007_audit_log.sql</code> from the project, and press Run. This page fills in straight away.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Filter by person">
            <span className="mr-1 text-[12px] font-medium uppercase tracking-[0.12em]">Person</span>
            <Link href={href({ actor: "" })} className={chip(!actorFilter)}>Everyone</Link>
            {people.map((p) => <Link key={p} href={href({ actor: p })} className={chip(actorFilter === p)}>{p}</Link>)}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Filter by type">
            <span className="mr-1 text-[12px] font-medium uppercase tracking-[0.12em]">Type</span>
            {TYPES.map((t) => <Link key={t.key} href={href({ type: t.key })} className={chip(type === t.key)}>{t.label}</Link>)}
          </div>

          {rows.length === 0 ? (
            <div className="card mt-6 flex flex-col items-center p-10 text-center">
              <EmptyActivity className="h-36 w-auto" />
              <h2 className="mt-4">Nothing here yet</h2>
              <p className="mt-1 max-w-sm text-sm">Actions such as creating an exam, editing students or deleting an attempt will appear here as they happen.</p>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {groups.map((g) => (
                <section key={g.label + g.items[0].id}>
                  <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-slate-500">{g.label}</h2>
                  <ul className="card divide-y divide-n300/60 overflow-hidden">
                    {g.items.map((r) => {
                      const cat = CATEGORY[r.action.split(".")[0]] ?? CATEGORY.auth, d = new Date(r.at);
                      return (
                        <li key={r.id} className="flex items-start gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
                          <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${avatar(r.actor_name)}`}>{r.actor_name[0]?.toUpperCase()}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-n900"><b>{r.actor_name}</b> <span className="break-words">{r.summary.charAt(0).toLowerCase() + r.summary.slice(1)}</span></p>
                            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
                              <span className={`chip ${cat.cls}`}>{cat.label}</span>
                              <span title={formatDateTime(d)}>{formatTime(d)} ({timeAgo(d)})</span>
                              <span className="hidden sm:inline">on {r.actor_email}</span>
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
              {rows.length >= 200 && <p className="text-center text-sm">Showing the latest 200 entries. Use the filters to narrow down.</p>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

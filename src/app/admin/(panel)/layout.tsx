import { headers } from "next/headers";
import Logo from "@/components/Logo";
import AdminNav from "@/components/AdminNav";
import SignOutButton from "@/components/SignOutButton";
import Link from "next/link";
import NavProgress from "@/components/NavProgress";
import { ADMIN_EMAIL_HEADER, ADMIN_NAME_HEADER } from "@/lib/adminHeader";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  // The middleware already verified the session once and passes the email along.
  const h = headers();
  const email = h.get(ADMIN_EMAIL_HEADER) ?? "";
  let name = "";
  try { name = decodeURIComponent(h.get(ADMIN_NAME_HEADER) ?? ""); } catch { /* ignore */ }
  return (
    <div className="min-h-screen bg-n50 md:flex">
      <NavProgress />
      {/* Phone: a compact two-row header. Desktop: the full left rail. */}
      <aside className="bg-rail text-slate-200 md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:gap-8 md:p-5">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 md:block md:p-0">
          <div className="text-[15px] md:hidden"><Logo dark size={32} href="/admin" /></div>
          <div className="hidden text-[15px] md:block"><Logo dark stacked href="/admin" /></div>
          <div className="md:hidden"><SignOutButton /></div>
        </div>
        <div className="px-4 pb-3 pt-2 md:p-0">
          <p className="mb-2 hidden px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500 md:block">Main menu</p>
          <AdminNav />
        </div>
        <div className="mt-auto hidden md:block">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{(name[0] ?? email[0] ?? "A").toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-white">{name || "Administrator"}</div>
              <div className="truncate text-xs text-slate-400" title={email}>{email}</div>
            </div>
          </div>
          <Link href="/admin/who" className="mt-2 block rounded-xl px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white">Not {name || "you"}? Switch</Link>
          <SignOutButton />
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8 xl:px-10"><div className="max-w-6xl">{children}</div></main>
    </div>
  );
}

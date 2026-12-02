import Logo from "@/components/Logo";
import AdminNav from "@/components/AdminNav";
import SignOutButton from "@/components/SignOutButton";
import { getAdminUser } from "@/lib/supabase/server";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser();
  const initial = (user?.email ?? "A")[0].toUpperCase();
  return (
    <div className="min-h-screen bg-n50 md:flex">
      <aside className="flex flex-col gap-4 bg-rail p-4 text-slate-200 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:gap-8 md:p-5">
        <div className="text-[15px]"><Logo dark stacked /></div>
        <div>
          <p className="mb-2 hidden px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500 md:block">Main menu</p>
          <AdminNav />
        </div>
        <div className="mt-auto flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{initial}</span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm text-white">{user?.email}</div>
            <div className="text-xs text-slate-400">Administrator</div>
          </div>
        </div>
        <SignOutButton />
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-9">{children}</main>
    </div>
  );
}

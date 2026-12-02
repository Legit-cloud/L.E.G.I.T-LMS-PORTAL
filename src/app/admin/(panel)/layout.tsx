import Link from "next/link";
import Logo from "@/components/Logo";
import SignOutButton from "@/components/SignOutButton";
import { getAdminUser } from "@/lib/supabase/server";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser();
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-rail px-5 py-4 text-slate-200 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:py-6">
        <div className="flex items-center justify-between md:block">
          <div className="text-[15px]"><Logo dark /></div>
          <div className="text-xs text-slate-400 md:mt-1">Administrator</div>
        </div>
        <nav className="mt-3 flex gap-4 text-sm md:mt-8 md:flex-col md:gap-1">
          <Link href="/admin" className="rounded-md px-0 py-1 hover:text-white md:px-3 md:py-2 md:hover:bg-white/10">Exams</Link>
        </nav>
        <div className="mt-3 flex items-center gap-3 md:absolute md:bottom-6 md:left-5 md:mt-0 md:flex-col md:items-start md:gap-1">
          <span className="max-w-[12rem] truncate text-xs text-slate-400">{user?.email}</span>
          <SignOutButton />
        </div>
      </aside>
      <main className="min-w-0 flex-1 bg-white px-5 py-6 md:px-10 md:py-8">{children}</main>
    </div>
  );
}

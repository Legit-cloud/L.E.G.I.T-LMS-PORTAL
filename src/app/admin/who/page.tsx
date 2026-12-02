import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { UserSwitch, Warning } from "@phosphor-icons/react/dist/ssr";
import Logo from "@/components/Logo";
import { ADMIN_EMAIL_HEADER, ADMIN_NAME_HEADER } from "@/lib/adminHeader";

export const metadata: Metadata = { title: "Who is using the account?" };

export default function WhoPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  const h = headers();
  const email = h.get(ADMIN_EMAIL_HEADER) ?? "";
  const current = h.get(ADMIN_NAME_HEADER);
  const name = current ? decodeURIComponent(current) : "";
  return (
    <main className="page-wash flex min-h-screen flex-col">
      <header className="flex h-16 items-center px-4 sm:px-8"><div className="text-[15px]"><Logo href="/admin" /></div></header>
      <div className="flex flex-1 items-center justify-center px-4 pb-10">
        <form action="/api/admin/actor" method="post" className="card w-full max-w-md p-6 shadow-lift sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-tint-blue text-primary"><UserSwitch size={28} weight="duotone" /></span>
          <h1 className="mt-4 text-2xl">Who is using the account?</h1>
          <p className="mt-1 text-sm">You are signed in as <b className="text-n900">{email}</b>. Several teammates can share it, so enter your name. Everything you do is recorded under it on the Activity page.</p>
          {searchParams.error && <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-tint-rose px-3.5 py-2.5 text-sm text-danger"><Warning size={18} weight="fill" className="mt-0.5 shrink-0" />Enter your name to continue.</p>}
          <input type="hidden" name="next" value={searchParams.next ?? "/admin"} />
          <label className="label mt-5" htmlFor="name">Your name</label>
          <input id="name" name="name" required autoFocus maxLength={40} defaultValue={name} className="input" placeholder="e.g. Tunde" />
          <button className="btn-primary mt-5 w-full py-3">Continue</button>
          {name && <Link href="/admin" className="mt-3 block text-center text-sm hover:text-primary">Cancel, I am still {name}</Link>}
        </form>
      </div>
    </main>
  );
}

import { SignOut } from "@phosphor-icons/react/dist/ssr";

/** A plain form: no client JavaScript needed. */
export default function SignOutButton() {
  return (
    <form action="/api/admin/logout" method="post">
      <button className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white">
        <SignOut size={18} /> Sign out
      </button>
    </form>
  );
}

"use client";
import { useState } from "react";
import { CircleNotch, SignOut } from "@phosphor-icons/react/dist/ssr";

/** A plain form post. The only JavaScript is the instant "Signing out" feedback. */
export default function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <form action="/api/admin/logout" method="post" onSubmit={() => setBusy(true)}>
      <button disabled={busy} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-70">
        {busy ? <CircleNotch size={18} className="animate-spin" /> : <SignOut size={18} />}{busy ? "Signing out" : "Sign out"}
      </button>
    </form>
  );
}

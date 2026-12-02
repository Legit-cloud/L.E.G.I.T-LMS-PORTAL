"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Logo from "@/components/Logo";
import { Lock } from "@phosphor-icons/react/dist/ssr";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (error) {
      setError("Invalid email or password.");
      setBusy(false);
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="page-wash flex min-h-screen items-center justify-center px-5">
      <form onSubmit={onSubmit} className="card w-full max-w-md p-7 shadow-lift">
        <div className="text-xl"><Logo /></div>
        <span className="chip mt-6 gap-1.5 bg-tint-blue text-primary"><Lock size={14} weight="bold" />Administrators only</span>
        <h2 className="mt-3 text-2xl">Sign in</h2>
        <div className="mt-5">
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
        </div>
        <div className="mt-4">
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        <button className="btn-primary mt-6 w-full py-3" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
      </form>
    </main>
  );
}

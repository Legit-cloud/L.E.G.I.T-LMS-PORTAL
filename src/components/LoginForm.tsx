"use client";
import { useState } from "react";
import { Eye, EyeSlash, Lock, Warning, CircleNotch } from "@phosphor-icons/react/dist/ssr";

const MESSAGES: Record<string, string> = {
  invalid: "That email or password is not correct. Check them and try again.",
  missing: "Enter your email and password.",
  name: "Enter your name so your team can see who made each change.",
};

/** A normal HTML form posting to the server. The JavaScript here only adds the show/hide toggle and the busy state. */
export default function LoginForm({ error }: { error?: string }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form action="/api/admin/login" method="post" onSubmit={() => setBusy(true)} className="mt-6" noValidate={false}>
      {error && (
        <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-tint-rose px-3.5 py-2.5 text-sm text-danger">
          <Warning size={18} weight="fill" className="mt-0.5 shrink-0" />{MESSAGES[error] ?? MESSAGES.invalid}
        </p>
      )}
      <label className="label" htmlFor="name">Your name</label>
      <input id="name" name="name" type="text" required autoFocus maxLength={40} autoComplete="name" className="input" placeholder="e.g. Tunde" />
      <p className="mt-1.5 text-[12px]">Several teammates can share one account, so every action is recorded under this name.</p>

      <label className="label mt-4" htmlFor="email">Email address</label>
      <input id="email" name="email" type="email" required autoComplete="username" className="input" placeholder="you@school.com" />

      <label className="label mt-4" htmlFor="password">Password</label>
      <div className="relative">
        <input id="password" name="password" type={show ? "text" : "password"} required autoComplete="current-password" className="input pr-12" />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:bg-n100 hover:text-n900">
          {show ? <EyeSlash size={20} /> : <Eye size={20} />}
        </button>
      </div>

      <button className="btn-primary mt-6 w-full gap-2 py-3" disabled={busy}>
        {busy ? <><CircleNotch size={18} weight="bold" className="animate-spin" />Signing in</> : <><Lock size={16} weight="bold" />Sign in</>}
      </button>
    </form>
  );
}

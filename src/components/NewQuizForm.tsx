"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "@phosphor-icons/react/dist/ssr";

export default function NewQuizForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [minutes, setMinutes] = useState(60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, time_limit_minutes: minutes }),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(body.error ?? "Could not create exam");
      setBusy(false);
      return;
    }
    router.push(`/admin/builder/${body.id}`);
  }

  return (
    <form onSubmit={create} id="new" className="card scroll-mt-6 grid gap-4 p-5 sm:grid-cols-[1fr_9rem_auto] sm:items-end sm:p-6">
      <div>
        <label className="label" htmlFor="qt">New exam title</label>
        <input id="qt" className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="SS3 Mock Examination" />
      </div>
      <div>
        <label className="label" htmlFor="qm">Time limit (minutes)</label>
        <input id="qm" type="number" min={1} className="input" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
      </div>
      <button className="btn-primary gap-2" disabled={busy}><Plus size={16} weight="bold" />{busy ? "Creating" : "Create exam"}</button>
      {error && <p role="alert" className="text-sm text-danger sm:col-span-3">{error}</p>}
    </form>
  );
}

"use client";
import Link from "next/link";
import { useState } from "react";
import { ChartBar, Check, Copy, PencilSimple, Stack, Timer, Users } from "@phosphor-icons/react/dist/ssr";

type Props = { id: string; title: string; active: boolean; sections: number; minutes: number; submissions: number };

export default function ExamCard({ id, title, active, sections, minutes, submissions }: Props) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(`${window.location.origin}/quiz/${id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <li className="card flex flex-col gap-4 p-5 transition hover:shadow-lift sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${active ? "bg-teal ring-4 ring-teal/15" : "bg-slate-300"}`} aria-hidden="true" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 break-words text-lg leading-snug">{title}</h3>
            <span className={`chip ${active ? "bg-tint-teal text-teal" : "bg-n100 text-n700"}`}>{active ? "Live" : "Draft"}</span>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
            <span className="inline-flex items-center gap-1.5"><Stack size={15} />{sections} section{sections === 1 ? "" : "s"}</span>
            <span className="inline-flex items-center gap-1.5"><Timer size={15} />{minutes} min</span>
            <span className="inline-flex items-center gap-1.5"><Users size={15} />{submissions} submission{submissions === 1 ? "" : "s"}</span>
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {active && (
          <button onClick={copy} className="btn-secondary gap-1.5 px-3.5 py-2" aria-live="polite">
            {copied ? <><Check size={15} weight="bold" className="text-teal" />Copied</> : <><Copy size={15} weight="bold" />Copy link</>}
          </button>
        )}
        <Link href={`/admin/builder/${id}`} className="btn-secondary gap-1.5 px-3.5 py-2"><PencilSimple size={15} weight="bold" />Edit</Link>
        <Link href={`/admin/results/${id}`} className="btn-secondary gap-1.5 px-3.5 py-2"><ChartBar size={15} weight="bold" />Results</Link>
      </div>
    </li>
  );
}

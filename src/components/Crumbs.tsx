import Link from "next/link";

/** "Exams / SS3 Mock / Results": shows where you are and links back up. */
export default function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-x-1.5 text-[13px]">
      {items.map((it, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1.5">
          {i > 0 && <span className="text-slate-400">/</span>}
          {it.href ? <Link href={it.href} className="hover:text-primary">{it.label}</Link> : <span className="max-w-[16rem] truncate text-n900" aria-current="page">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

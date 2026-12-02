"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardText, ClockCounterClockwise, Users } from "@phosphor-icons/react/dist/ssr";

const items = [
  { href: "/admin", label: "Exams", Icon: ClipboardText, match: (p: string) => p === "/admin" || p.startsWith("/admin/builder") || p.startsWith("/admin/results") },
  { href: "/admin/students", label: "Students", Icon: Users, match: (p: string) => p.startsWith("/admin/students") },
  { href: "/admin/audit", label: "Activity", Icon: ClockCounterClockwise, match: (p: string) => p.startsWith("/admin/audit") },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 md:flex-col">
      {items.map(({ href, label, Icon, match }) => {
        const active = match(path);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active ? "bg-white text-n900 shadow-sm" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}
          >
            <Icon size={20} weight={active ? "fill" : "regular"} className={active ? "text-primary" : ""} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

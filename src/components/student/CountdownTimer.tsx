"use client";
import { useEffect, useRef, useState } from "react";
import { Clock } from "@phosphor-icons/react/dist/ssr";

export default function CountdownTimer({ deadline, onExpire }: { deadline: number; onExpire: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, deadline - Date.now()));
  const fired = useRef(false);

  useEffect(() => {
    const tick = () => {
      const ms = Math.max(0, deadline - Date.now());
      setLeft(ms);
      if (ms === 0 && !fired.current) { fired.current = true; onExpire(); }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [deadline, onExpire]);

  const total = Math.ceil(left / 1000);
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const low = left <= 5 * 60_000;
  return (
    <div className={`rounded-xl px-3 py-1 text-right transition-colors ${low ? "bg-tint-rose" : "bg-n100"}`} aria-live="off">
      <div className="flex items-center justify-end gap-1 text-[10px] font-medium uppercase tracking-[0.14em] text-n700"><Clock size={12} weight="bold" />Time left</div>
      <div className={`text-xl font-bold leading-none tabular-nums sm:text-[28px] ${low ? "text-danger" : "text-n900"}`}>
        {h > 0 ? `${h}:` : ""}{pad(m)}:{pad(s)}
      </div>
    </div>
  );
}

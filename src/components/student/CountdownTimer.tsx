"use client";
import { useEffect, useRef, useState } from "react";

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
    <div className="text-right" aria-live="off">
      <div className="text-[11px] font-medium uppercase tracking-wide text-n700">Time left</div>
      <div className={`font-bold tabular-nums leading-none sm:text-[32px] text-2xl ${low ? "text-danger" : "text-n900"}`}>
        {h > 0 ? `${h}:` : ""}{pad(m)}:{pad(s)}
      </div>
    </div>
  );
}

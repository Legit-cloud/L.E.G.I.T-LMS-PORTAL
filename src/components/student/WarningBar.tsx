import { ShieldWarning } from "@phosphor-icons/react/dist/ssr";

/** Integrity bar: one segment per allowed warning, filling red as violations accumulate. */
export default function WarningBar({ count, max }: { count: number; max: number }) {
  if (max <= 0) return null;
  const danger = count >= max - 1;
  return (
    <div className="flex items-center gap-2.5" aria-label={`Warnings ${count} of ${max}`}>
      <ShieldWarning size={18} weight={count ? "fill" : "regular"} className={count ? (danger ? "text-danger" : "text-amber-500") : "text-slate-400"} />
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: Math.min(max, 12) }, (_, i) => (
          <span key={i} className={`h-2 w-5 rounded-full transition-colors sm:w-7 ${i < count ? (danger ? "bg-danger" : "bg-amber-400") : "bg-n300"}`} />
        ))}
      </div>
      <span className={`text-[13px] font-semibold tabular-nums ${danger && count ? "text-danger" : "text-n700"}`}>{count} / {max}</span>
    </div>
  );
}

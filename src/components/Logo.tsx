/** Text wordmark. Full name on desktop, short name on mobile. No icon (PRD). */
export default function Logo({ dark = false }: { dark?: boolean }) {
  const base = dark ? "text-white" : "text-n900";
  const light = dark ? "text-slate-300" : "text-n700";
  return (
    <span className={`whitespace-nowrap ${base}`}>
      <span className="font-bold">
        L<span className="text-primary">.</span>E<span className="text-primary">.</span>G
        <span className="text-primary">.</span>I<span className="text-primary">.</span>T
      </span>
      <span className={`ml-1.5 font-normal ${light}`}>
        <span className="hidden sm:inline">Innovation Hub </span>LMS
      </span>
    </span>
  );
}

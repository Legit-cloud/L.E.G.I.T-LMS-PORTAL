import Image from "next/image";
import Link from "next/link";
import mark from "@/assets/logo-mark.png";
import full from "@/assets/logo-full.png";

/**
 * Navbar wordmark: the globe mark plus the name. Full name on desktop, short name on mobile.
 * `dark` is for the navy admin sidebar, where the mark sits on a white tile so it stays readable.
 * `stacked` puts the full name on a second line for narrow spaces.
 */
export default function Logo({ dark = false, stacked = false, size = 36, href }: { dark?: boolean; stacked?: boolean; size?: number; href?: string }) {
  const base = dark ? "text-white" : "text-n900";
  const light = dark ? "text-slate-300" : "text-n700";
  const dot = <span className="text-primary">.</span>;
  const wordmark = <span className="font-bold">L{dot}E{dot}G{dot}I{dot}T</span>;
  const content = (
    <span className={`inline-flex items-center gap-2.5 ${stacked ? "" : "whitespace-nowrap"} ${base}`}>
      <span className={`flex shrink-0 items-center justify-center rounded-xl ${dark ? "bg-white p-1" : ""}`}>
        <Image src={mark} alt="" width={size} height={size} priority style={{ width: size, height: size }} />
      </span>
      {stacked ? (
        <span className="min-w-0 leading-tight">
          <span className="block">{wordmark}</span>
          <span className={`block text-[12px] font-normal ${light}`}>Innovation Hub LMS</span>
        </span>
      ) : (
        <span>
          {wordmark}
          <span className={`ml-1.5 font-normal ${light}`}><span className="hidden sm:inline">Innovation Hub </span>LMS</span>
        </span>
      )}
    </span>
  );
  return href ? <Link href={href} aria-label="L.E.G.I.T Innovation Hub LMS, go to the home page" className="rounded-lg">{content}</Link> : content;
}

/** The complete stacked logo (globe, name and "Innovation Hub"), for the login card and large placements. */
export function LogoFull({ width = 150, href }: { width?: number; href?: string }) {
  const img = <Image src={full} alt="L.E.G.I.T Innovation Hub" width={width} height={Math.round(width * (full.height / full.width))} priority style={{ width, height: "auto" }} />;
  return href ? <Link href={href} aria-label="Go to the home page">{img}</Link> : img;
}

/**
 * Flat illustrations in the brand colours. Pure SVG, no images and no JavaScript, so they cost almost nothing to load.
 * Palette: navy #1E293B, blue #2563EB / #DBEAFE, teal #0D9488 / #CCFBF1, amber #FBBF24, violet #C4B5FD, rose #FDA4AF.
 */
type P = { className?: string };
const svgProps = (c?: string) => ({ className: c, fill: "none", "aria-hidden": true, xmlns: "http://www.w3.org/2000/svg" } as const);
const shadow = { filter: "drop-shadow(0 10px 18px rgba(15,23,42,.12))" };

/** Laptop running an exam, with a score card and a "submitted" badge floating around it. */
export function HeroIllustration({ className }: P) {
  return (
    <svg viewBox="0 0 560 440" {...svgProps(className)}>
      <ellipse cx="280" cy="232" rx="256" ry="190" fill="#DBEAFE" opacity=".6" />
      <circle cx="64" cy="96" r="9" fill="#FBBF24" /><circle cx="506" cy="70" r="6" fill="#0D9488" /><circle cx="528" cy="372" r="11" fill="#C4B5FD" /><circle cx="40" cy="250" r="5" fill="#2563EB" />
      <path d="M470 120l10 10m0-10l-10 10" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
      {/* laptop */}
      <g style={shadow}>
        <rect x="118" y="74" width="324" height="224" rx="18" fill="#1E293B" />
        <rect x="130" y="86" width="300" height="200" rx="9" fill="#fff" />
        <path d="M82 298h396l-26 22a14 14 0 0 1-9 3H117a14 14 0 0 1-9-3z" fill="#CBD5E1" /><rect x="236" y="298" width="88" height="7" rx="3.5" fill="#94A3B8" />
      </g>
      <rect x="130" y="86" width="300" height="24" rx="9" fill="#F1F5F9" /><circle cx="146" cy="98" r="4" fill="#FDA4AF" /><circle cx="160" cy="98" r="4" fill="#FBBF24" /><circle cx="174" cy="98" r="4" fill="#5EEAD4" />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={146 + i * 36} y="124" width="30" height="5" rx="2.5" fill={i < 2 ? "#2563EB" : "#E2E8F0"} />)}
      <rect x="146" y="144" width="150" height="9" rx="4.5" fill="#0F172A" /><rect x="146" y="160" width="104" height="9" rx="4.5" fill="#94A3B8" />
      <rect x="368" y="138" width="52" height="20" rx="10" fill="#FFF1F2" /><circle cx="380" cy="148" r="4.5" stroke="#EF4444" strokeWidth="1.6" /><rect x="390" y="145" width="22" height="6" rx="3" fill="#EF4444" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="146" y={182 + i * 24} width="268" height="19" rx="9.5" fill={i === 1 ? "#2563EB" : "#fff"} stroke={i === 1 ? "#2563EB" : "#CBD5E1"} />
          <rect x="152" y={186 + i * 24} width="11" height="11" rx="3.5" fill={i === 1 ? "#fff" : "#F1F5F9"} opacity={i === 1 ? ".35" : 1} />
          <rect x="172" y={189 + i * 24} width={[92, 118, 80, 104][i]} height="5" rx="2.5" fill={i === 1 ? "#fff" : "#CBD5E1"} />
        </g>
      ))}
      {/* score card */}
      <g transform="translate(372 30)" style={shadow}>
        <rect width="150" height="100" rx="18" fill="#fff" stroke="#E2E8F0" />
        <circle cx="46" cy="50" r="27" stroke="#E2E8F0" strokeWidth="9" /><circle cx="46" cy="50" r="27" stroke="#0D9488" strokeWidth="9" strokeLinecap="round" strokeDasharray="156 170" transform="rotate(-90 46 50)" />
        <text x="46" y="55" textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">92%</text>
        <rect x="88" y="34" width="44" height="8" rx="4" fill="#0F172A" /><rect x="88" y="50" width="34" height="7" rx="3.5" fill="#CBD5E1" /><rect x="88" y="64" width="40" height="7" rx="3.5" fill="#CBD5E1" />
      </g>
      {/* submitted badge */}
      <g transform="translate(34 318)" style={shadow}>
        <rect width="176" height="62" rx="16" fill="#fff" stroke="#E2E8F0" />
        <circle cx="34" cy="31" r="17" fill="#CCFBF1" /><path d="M26 31.5l6 6 11-12" stroke="#0D9488" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="62" y="19" width="84" height="9" rx="4.5" fill="#0F172A" /><rect x="62" y="36" width="58" height="7" rx="3.5" fill="#CBD5E1" />
      </g>
      {/* shield */}
      <g transform="translate(452 250)" style={shadow}>
        <rect width="66" height="66" rx="18" fill="#1E293B" />
        <path d="M33 16l15 5.5v11c0 9-6 15.5-15 19-9-3.5-15-10-15-19v-11z" fill="#2563EB" /><path d="M26 33l5 5 9-10" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Step 1: build an exam from section cards, or import a document. */
export function BuildIllustration({ className }: P) {
  return (
    <svg viewBox="0 0 380 280" {...svgProps(className)}>
      <rect x="14" y="20" width="352" height="244" rx="28" fill="#EFF6FF" />
      <g style={shadow}>
        <rect x="44" y="46" width="230" height="86" rx="14" fill="#fff" /><rect x="44" y="46" width="6" height="86" rx="3" fill="#2563EB" />
        <rect x="66" y="62" width="110" height="10" rx="5" fill="#0F172A" /><rect x="66" y="82" width="170" height="7" rx="3.5" fill="#CBD5E1" />
        <rect x="66" y="98" width="140" height="7" rx="3.5" fill="#CBD5E1" /><rect x="66" y="114" width="60" height="9" rx="4.5" fill="#CCFBF1" />
        <rect x="74" y="148" width="230" height="86" rx="14" fill="#fff" /><rect x="74" y="148" width="6" height="86" rx="3" fill="#0D9488" />
        <rect x="96" y="164" width="96" height="10" rx="5" fill="#0F172A" /><rect x="96" y="184" width="160" height="7" rx="3.5" fill="#CBD5E1" /><rect x="96" y="200" width="120" height="7" rx="3.5" fill="#CBD5E1" />
      </g>
      <g transform="translate(272 70)" style={shadow}>
        <rect width="84" height="104" rx="12" fill="#fff" stroke="#E2E8F0" /><path d="M54 0l30 30H62a8 8 0 0 1-8-8z" fill="#DBEAFE" />
        <rect x="14" y="44" width="52" height="6" rx="3" fill="#CBD5E1" /><rect x="14" y="58" width="40" height="6" rx="3" fill="#CBD5E1" />
        <text x="42" y="92" textAnchor="middle" fontSize="13" fontWeight="700" fill="#2563EB">.docx</text>
      </g>
      <circle cx="320" cy="214" r="26" fill="#2563EB" style={shadow} /><path d="M320 202v24m-12-12h24" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <circle cx="36" cy="236" r="6" fill="#FBBF24" /><circle cx="344" cy="40" r="5" fill="#C4B5FD" />
    </svg>
  );
}

/** Step 2: a student on a phone, with a warning shield and timer. */
export function SitIllustration({ className }: P) {
  return (
    <svg viewBox="0 0 380 280" {...svgProps(className)}>
      <rect x="14" y="20" width="352" height="244" rx="28" fill="#F0FDFA" />
      <g style={shadow}>
        <rect x="132" y="28" width="116" height="226" rx="22" fill="#1E293B" /><rect x="140" y="40" width="100" height="202" rx="14" fill="#fff" />
        <rect x="170" y="32" width="40" height="6" rx="3" fill="#0F172A" />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={148 + i * 22} y="52" width="18" height="4" rx="2" fill={i < 2 ? "#2563EB" : "#E2E8F0"} />)}
        <rect x="150" y="68" width="78" height="8" rx="4" fill="#0F172A" /><rect x="150" y="82" width="56" height="8" rx="4" fill="#94A3B8" />
        {[0, 1, 2].map((i) => <rect key={i} x="148" y={104 + i * 30} width="84" height="24" rx="8" fill={i === 1 ? "#2563EB" : "#fff"} stroke={i === 1 ? "#2563EB" : "#CBD5E1"} />)}
        <rect x="156" y="161" width="40" height="6" rx="3" fill="#fff" /><rect x="156" y="111" width="46" height="6" rx="3" fill="#CBD5E1" /><rect x="156" y="195" width="52" height="6" rx="3" fill="#CBD5E1" />
        <rect x="188" y="214" width="44" height="18" rx="9" fill="#2563EB" />
      </g>
      <g transform="translate(34 62)" style={shadow}>
        <rect width="92" height="46" rx="14" fill="#fff" /><circle cx="26" cy="23" r="13" stroke="#EF4444" strokeWidth="3.5" /><path d="M26 15v8l5 3" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
        <rect x="48" y="14" width="34" height="8" rx="4" fill="#0F172A" /><rect x="48" y="28" width="24" height="6" rx="3" fill="#CBD5E1" />
      </g>
      <g transform="translate(262 140)" style={shadow}>
        <rect width="84" height="56" rx="14" fill="#fff" /><path d="M24 12l14 5v10c0 8-5.500 13-14 16-8.500-3-14-8-14-16V17z" fill="#FDE68A" /><path d="M18 28l4 4 8-9" stroke="#B45309" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="46" y="16" width="28" height="8" rx="4" fill="#0F172A" /><rect x="46" y="30" width="20" height="6" rx="3" fill="#CBD5E1" />
      </g>
      <circle cx="326" cy="52" r="6" fill="#0D9488" /><circle cx="46" cy="222" r="7" fill="#C4B5FD" />
    </svg>
  );
}

/** Step 3: results, bar chart, score ring and a CSV file. */
export function ResultsIllustration({ className }: P) {
  return (
    <svg viewBox="0 0 380 280" {...svgProps(className)}>
      <rect x="14" y="20" width="352" height="244" rx="28" fill="#FFFBEB" />
      <g style={shadow}>
        <rect x="40" y="48" width="220" height="150" rx="16" fill="#fff" />
        <rect x="60" y="66" width="80" height="9" rx="4.5" fill="#0F172A" />
        {[48, 80, 62, 104, 90].map((h, i) => <rect key={i} x={64 + i * 38} y={186 - h} width="24" height={h} rx="7" fill={["#93C5FD", "#2563EB", "#5EEAD4", "#0D9488", "#2563EB"][i]} />)}
        <path d="M56 186h188" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g transform="translate(228 112)" style={shadow}>
        <rect width="118" height="112" rx="16" fill="#fff" />
        <circle cx="59" cy="46" r="28" stroke="#E2E8F0" strokeWidth="9" /><circle cx="59" cy="46" r="28" stroke="#0D9488" strokeWidth="9" strokeLinecap="round" strokeDasharray="140 176" transform="rotate(-90 59 46)" />
        <text x="59" y="51" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A">78%</text>
        <rect x="26" y="88" width="66" height="8" rx="4" fill="#CBD5E1" />
      </g>
      <g transform="translate(50 214)" style={shadow}>
        <rect width="96" height="34" rx="10" fill="#0D9488" /><text x="48" y="22" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Export CSV</text>
      </g>
      <circle cx="334" cy="46" r="7" fill="#FBBF24" /><circle cx="30" cy="30" r="5" fill="#2563EB" />
    </svg>
  );
}

const emptyBase = (children: React.ReactNode, c?: string) => (
  <svg viewBox="0 0 220 160" {...svgProps(c)}>
    <ellipse cx="110" cy="84" rx="96" ry="68" fill="#EFF6FF" />
    {children}
    <circle cx="28" cy="40" r="5" fill="#FBBF24" /><circle cx="196" cy="118" r="6" fill="#C4B5FD" /><circle cx="186" cy="36" r="4" fill="#0D9488" />
  </svg>
);

/** Dashboard empty state: a clipboard with a plus. */
export function EmptyExams({ className }: P) {
  return emptyBase(
    <g style={shadow}>
      <rect x="66" y="26" width="88" height="112" rx="14" fill="#fff" stroke="#E2E8F0" /><rect x="90" y="18" width="40" height="18" rx="9" fill="#2563EB" />
      <rect x="82" y="56" width="56" height="7" rx="3.5" fill="#CBD5E1" /><rect x="82" y="72" width="40" height="7" rx="3.5" fill="#CBD5E1" />
      <circle cx="138" cy="112" r="20" fill="#2563EB" /><path d="M138 102v20m-10-10h20" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
    </g>, className);
}

/** Empty activity / history. */
export function EmptyActivity({ className }: P) {
  return emptyBase(
    <g style={shadow}>
      <rect x="62" y="28" width="96" height="104" rx="14" fill="#fff" stroke="#E2E8F0" />
      {[0, 1, 2].map((i) => <g key={i}><circle cx="82" cy={56 + i * 28} r="7" fill={["#93C5FD", "#5EEAD4", "#FDE68A"][i]} /><rect x="97" y={52 + i * 28} width={[44, 36, 50][i]} height="7" rx="3.5" fill="#CBD5E1" /></g>)}
    </g>, className);
}

/** Empty results. */
export function EmptyResults({ className }: P) {
  return emptyBase(
    <g style={shadow}>
      <rect x="56" y="30" width="108" height="100" rx="14" fill="#fff" stroke="#E2E8F0" />
      {[26, 44, 34].map((h, i) => <rect key={i} x={76 + i * 28} y={112 - h} width="18" height={h} rx="5" fill="#E2E8F0" />)}
      <path d="M72 112h76" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
    </g>, className);
}

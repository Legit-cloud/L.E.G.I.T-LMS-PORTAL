/**
 * Question image helpers shared by the browser and the server.
 *
 * An image URL may carry its size in the fragment ("...png#800x600"). The browser never sends the fragment to
 * the server, so it costs nothing, and the student page uses it to reserve the right space before the image loads.
 */
export type Img = { src: string; w?: number; h?: number };

export const withSize = (url: string, w?: number, h?: number) => (w && h ? `${url}#${Math.round(w)}x${Math.round(h)}` : url);

export function parseImg(url: string | null | undefined): Img | null {
  if (!url) return null;
  const i = url.indexOf("#");
  if (i < 0) return { src: url };
  const m = url.slice(i + 1).match(/^(\d{1,5})x(\d{1,5})$/);
  return { src: url.slice(0, i), w: m ? Number(m[1]) : undefined, h: m ? Number(m[2]) : undefined };
}

/** Intrinsic size of an SVG from its width/height, or from its viewBox. */
export function svgSize(text: string): { w: number; h: number } | null {
  const tag = text.match(/<svg\b[^>]*>/i)?.[0];
  if (!tag) return null;
  const num = (name: string) => {
    const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*["']\\s*([0-9.]+)\\s*(px)?\\s*["']`, "i"));
    return m ? parseFloat(m[1]) : NaN;
  };
  let w = num("width"), h = num("height");
  if (!(w > 0 && h > 0)) {
    const vb = tag.match(/viewBox\s*=\s*["']\s*[-0-9.]+[\s,]+[-0-9.]+[\s,]+([0-9.]+)[\s,]+([0-9.]+)\s*["']/i);
    if (!vb) return null;
    w = parseFloat(vb[1]); h = parseFloat(vb[2]);
  }
  return w > 0 && h > 0 ? { w: Math.round(w), h: Math.round(h) } : null;
}

/**
 * An SVG shown through an <img> tag cannot run scripts, but the file can also be opened directly, so we refuse
 * anything that could: scripts, event handlers, foreignObject, javascript: links, and external references.
 */
export function svgProblem(text: string): string | null {
  if (!/<svg\b/i.test(text)) return "That file is not a valid SVG.";
  if (/<script\b|<foreignObject\b|\son[a-z]+\s*=|javascript:|<iframe\b|<embed\b|<object\b/i.test(text)) return "That SVG contains scripts or embedded content, which is not allowed.";
  if (/(?:href|src)\s*=\s*["']\s*(?:https?:)?\/\//i.test(text) || /url\(\s*["']?\s*(?:https?:)?\/\//i.test(text)) return "That SVG loads other files from the internet. Use a self-contained SVG.";
  return null;
}

/** Width and height of a PNG, JPEG, GIF or WebP, read from the file header. */
export function rasterSize(b: Uint8Array): { w: number; h: number } | null {
  const u16be = (o: number) => (b[o] << 8) | b[o + 1];
  const u32be = (o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
  const u16le = (o: number) => b[o] | (b[o + 1] << 8);
  const u24le = (o: number) => b[o] | (b[o + 1] << 8) | (b[o + 2] << 16);
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50) return { w: u32be(16), h: u32be(20) };           // PNG
  if (b.length > 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return { w: u16le(6), h: u16le(8) }; // GIF
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {                                                  // JPEG
    let o = 2;
    while (o + 9 < b.length) {
      if (b[o] !== 0xff) { o++; continue; }
      const m = b[o + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { w: u16be(o + 7), h: u16be(o + 5) };
      o += 2 + u16be(o + 2);
    }
    return null;
  }
  if (b.length > 30 && b[0] === 0x52 && b[8] === 0x57 && b[9] === 0x45) {                                // WebP
    const kind = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (kind === "VP8X") return { w: u24le(24) + 1, h: u24le(27) + 1 };
    if (kind === "VP8L") { const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    if (kind === "VP8 ") return { w: u16le(26) & 0x3fff, h: u16le(28) & 0x3fff };
  }
  return null;
}

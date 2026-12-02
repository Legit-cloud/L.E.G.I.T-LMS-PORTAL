/* eslint-disable @next/next/no-img-element */
import { parseImg } from "@/lib/images";

/**
 * A question image that never makes the page jump: when the size is known it reserves the space up front.
 * Scales down to fit the card, never up, and stays sharp (SVGs are vector, photos are stored at 2x).
 */
export default function QuestionImage({ url, className = "", maxHeight = 240 }: { url: string; className?: string; maxHeight?: number }) {
  const img = parseImg(url);
  if (!img) return null;
  return (
    <img
      src={img.src}
      alt="Question diagram"
      width={img.w}
      height={img.h}
      decoding="async"
      draggable={false}
      style={{ maxHeight, width: "auto", maxWidth: "100%", ...(img.w && img.h ? { aspectRatio: `${img.w} / ${img.h}` } : {}) }}
      className={`mx-auto h-auto object-contain ${className}`}
    />
  );
}

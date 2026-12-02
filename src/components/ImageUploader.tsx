"use client";
import { useState } from "react";
import { ImageSquare, Link as LinkIcon, Trash } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/client";
import { svgProblem, svgSize, withSize } from "@/lib/images";
import QuestionImage from "@/components/QuestionImage";

const SVG_MAX = 300 * 1024;
const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} KB`;

type Props = { quizId: string; value: string | null; onChange: (url: string | null) => void };

export default function ImageUploader({ quizId, value, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true); setError(""); setInfo("");
    try {
      let body: Blob, type: string, ext: string, w: number | undefined, h: number | undefined;
      if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name)) {
        // Vector diagrams are uploaded untouched: tiny, and sharp at any size.
        if (file.size > SVG_MAX) throw new Error(`That SVG is ${kb(file.size)}. The limit is ${kb(SVG_MAX)}.`);
        const text = await file.text();
        const problem = svgProblem(text);
        if (problem) throw new Error(problem);
        const size = svgSize(text);
        body = new Blob([text], { type: "image/svg+xml" }); type = "image/svg+xml"; ext = "svg"; w = size?.w; h = size?.h;
      } else {
        if (!file.type.startsWith("image/")) throw new Error("Choose an image file (SVG, PNG, JPEG, WebP).");
        // Photos and scans: max 1200 px wide (sharp on phones), converted to compact WebP. No web worker, so nothing is fetched from a CDN.
        const imageCompression = (await import("browser-image-compression")).default;
        body = await imageCompression(file, { maxSizeMB: 0.35, maxWidthOrHeight: 1200, useWebWorker: false, fileType: "image/webp", initialQuality: 0.82 });
        type = body.type || "image/webp"; ext = type === "image/webp" ? "webp" : type.split("/")[1] || "jpg";
        const bmp = await createImageBitmap(body); w = bmp.width; h = bmp.height; bmp.close();
      }
      const supabase = createClient();
      const path = `${quizId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("quiz-images").upload(path, body, { contentType: type, cacheControl: "31536000" });
      if (error) throw error;
      onChange(withSize(supabase.storage.from("quiz-images").getPublicUrl(path).data.publicUrl, w, h));
      setInfo(`${ext.toUpperCase()}${w && h ? `, ${w} x ${h}` : ""}, ${kb(body.size)}`);
    } catch (err) {
      console.error("image upload failed", err);
      setError(err instanceof Error && !/storage|fetch|network/i.test(err.message) ? err.message : "Upload failed. Try again.");
    } finally { setBusy(false); }
  }

  async function importLink(e: React.FormEvent) {
    e.preventDefault();
    if (!link.trim()) return;
    setBusy(true); setError(""); setInfo("");
    try {
      const res = await fetch("/api/admin/image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: link.trim(), quizId }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not import that link.");
      onChange(data.url);
      setInfo(`${String(data.type).toUpperCase()}${data.width ? `, ${data.width} x ${data.height}` : ""}, ${kb(data.bytes)}, copied to your storage`);
      setLink(""); setLinkOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not import that link.");
    } finally { setBusy(false); }
  }

  return (
    <div>
      {value && (
        <div className="mb-2 inline-block max-w-full rounded-xl border border-n300/60 bg-white p-2">
          <QuestionImage url={value} maxHeight={160} />
        </div>
      )}
      {info && <p className="mb-2 text-[12px] text-teal">{info}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn-secondary cursor-pointer gap-2">
          <ImageSquare size={16} weight="bold" />{busy ? "Working" : value ? "Replace image" : "Upload image"}
          <input type="file" accept="image/svg+xml,image/png,image/jpeg,image/webp,image/gif,.svg" className="sr-only" onChange={onFile} disabled={busy} />
        </label>
        <button type="button" className="btn-secondary gap-2" onClick={() => setLinkOpen((v) => !v)} aria-expanded={linkOpen}><LinkIcon size={16} weight="bold" />Use a web link</button>
        {value && <button type="button" className="btn-ghost gap-1" onClick={() => { onChange(null); setInfo(""); }}><Trash size={14} weight="bold" />Remove</button>}
      </div>
      {linkOpen && (
        <form onSubmit={importLink} className="mt-2 rounded-xl bg-n100 p-3">
          <label className="label" htmlFor={`img-link-${quizId}`}>Wikimedia Commons image link</label>
          <div className="flex gap-2">
            <input id={`img-link-${quizId}`} className="input py-2" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://upload.wikimedia.org/..." inputMode="url" />
            <button className="btn-primary shrink-0 px-4 py-2" disabled={busy || !link.trim()}>Import</button>
          </div>
          <p className="mt-2 text-[12px]">The image is copied into your own storage, so it keeps working on exam day. Tip: for a photo, use <span className="font-mono">https://commons.wikimedia.org/wiki/Special:FilePath/File_name.jpg?width=800</span> to get a light 800 px version.</p>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

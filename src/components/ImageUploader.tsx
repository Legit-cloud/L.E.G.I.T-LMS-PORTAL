"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ImageSquare, UploadSimple, Trash } from "@phosphor-icons/react/dist/ssr";

export default function ImageUploader({
  quizId,
  value,
  onChange,
}: {
  quizId: string;
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const imageCompression = (await import("browser-image-compression")).default;
      const blob = await imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 1200, useWebWorker: true });
      const supabase = createClient();
      const path = `${quizId}/${crypto.randomUUID()}`;
      const { error } = await supabase.storage.from("quiz-images").upload(path, blob, { contentType: blob.type });
      if (error) throw error;
      onChange(supabase.storage.from("quiz-images").getPublicUrl(path).data.publicUrl);
    } catch (err) {
      console.error("image upload failed", err);
      setError("Upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="Question" className="mb-2 max-h-40 rounded-xl border border-n300/60 object-contain" />
      )}
      <div className="flex items-center gap-2">
        <label className="btn-secondary cursor-pointer">
          <ImageSquare size={16} weight="bold" className="mr-2" />{busy ? "Uploading" : value ? "Replace image" : "Upload image"}
          <input type="file" accept="image/*" className="sr-only" onChange={onFile} disabled={busy} />
        </label>
        {value && <button type="button" className="btn-ghost" onClick={() => onChange(null)}><Trash size={14} weight="bold" className="mr-1" />Remove</button>}
      </div>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}

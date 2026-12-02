import { NextResponse } from "next/server";
import { getActor } from "@/lib/audit";
import { createServiceClient } from "@/lib/supabase/server";
import { rasterSize, svgProblem, svgSize, withSize } from "@/lib/images";

/**
 * Copy an image from the web into our own storage, so exam day never depends on someone else's server.
 * Only Wikimedia hosts are accepted (this also rules out requests to private addresses).
 */
const EXTRA = new Set((process.env.IMAGE_HOSTS_EXTRA ?? "").split(",").filter(Boolean)); // for local testing only
const HOSTS = new Set(["upload.wikimedia.org", "commons.wikimedia.org", ...EXTRA]);
const TYPES: Record<string, string> = { "image/svg+xml": "svg", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
const MAX = { svg: 300 * 1024, raster: 700 * 1024 };
const UA = "LEGIT-LMS/1.0 (school exam platform; image import)";
const fail = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status });

export async function POST(req: Request) {
  if (!(await getActor())) return fail("Unauthorized", 401);
  const { url, quizId } = await req.json().catch(() => ({}));
  if (typeof url !== "string" || typeof quizId !== "string" || !/^[0-9a-f-]{36}$/i.test(quizId)) return fail("Paste a web link to an image.");

  let cur: URL;
  try { cur = new URL(url.trim()); } catch { return fail("That is not a valid web link."); }
  let res: Response | null = null;
  for (let hop = 0; hop < 5; hop++) {
    if ((cur.protocol !== "https:" && !EXTRA.has(cur.hostname)) || !HOSTS.has(cur.hostname)) return fail("Only links from Wikimedia Commons (commons.wikimedia.org or upload.wikimedia.org) can be imported. Download other images and upload the file instead.");
    res = await fetch(cur, { redirect: "manual", headers: { "User-Agent": UA, Accept: "image/*" }, signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (!res) return fail("Could not reach that link. Check it and try again.");
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) { cur = new URL(res.headers.get("location")!, cur); continue; }
    break;
  }
  if (!res || !res.ok) return fail(`Could not download that image (${res?.status ?? "no response"}). Use the direct image link, not the page link.`);

  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = TYPES[type];
  if (!ext) return fail("That link is not an image (it must be SVG, PNG, JPEG, WebP or GIF).");
  const buf = new Uint8Array(await res.arrayBuffer());
  const limit = ext === "svg" ? MAX.svg : MAX.raster;
  if (buf.length > limit) return fail(`That image is ${Math.round(buf.length / 1024)} KB. The limit is ${limit / 1024} KB. For photos, use a smaller version, for example add ?width=800 to a Special:FilePath link.`);

  let size: { w: number; h: number } | null;
  if (ext === "svg") {
    const text = new TextDecoder().decode(buf);
    const problem = svgProblem(text);
    if (problem) return fail(problem);
    size = svgSize(text);
  } else size = rasterSize(buf);

  const svc = createServiceClient();
  const path = `${quizId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await svc.storage.from("quiz-images").upload(path, buf, { contentType: type, cacheControl: "31536000" });
  if (error) return fail("Could not save the image. Try again.", 500);
  const publicUrl = svc.storage.from("quiz-images").getPublicUrl(path).data.publicUrl;
  return NextResponse.json({ url: withSize(publicUrl, size?.w, size?.h), width: size?.w, height: size?.h, bytes: buf.length, type: ext });
}

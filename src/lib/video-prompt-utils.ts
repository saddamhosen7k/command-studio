const QUOTE_RE = /"([^"\n]+)"|“([^”]+)”|‘([^’]+)’|'([^'\n]+)'/g;
export function dialoguesPreserved(original: string, compressed: string): boolean {
  const quotedLines = [...original.matchAll(QUOTE_RE)]
    .map((match) => (match[1] ?? match[2] ?? match[3] ?? match[4] ?? "").trim())
    .filter(Boolean);
  return quotedLines.every((line) => compressed.includes(line));
}

export const VIDEO_LIMIT = 5000;
export const VIDEO_PREFERRED = 4300;
export const VIDEO_TARGET = 4300;
export type Compressor = (text: string, attempt: number) => Promise<string | null>;
export type EnforceResult = { ok: true; video: string } | { ok: false; error: string };

/** Returns a video prompt of at most VIDEO_LIMIT chars (exact JS length) with all quoted source dialogue intact, or an error. Never truncates. */
export async function enforceVideoLimit(
  video: string,
  compress: Compressor,
  maxAttempts = 3,
): Promise<EnforceResult> {
  if (video.length <= VIDEO_LIMIT) return { ok: true, video };
  let fallback: string | null = null;
  let current = video;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const out = await compress(current, attempt);
    if (!out) continue;
    if (!dialoguesPreserved(video, out)) continue;
    if (out.length <= VIDEO_PREFERRED) return { ok: true, video: out };
    if (out.length <= VIDEO_LIMIT)
      fallback = fallback && fallback.length <= out.length ? fallback : out;
    current = out;
  }
  if (fallback) return { ok: true, video: fallback };
  return {
    ok: false,
    error:
      "ভিডিও প্রম্পট ৫০০০ অক্ষরের মধ্যে আনা যায়নি (সংলাপ অক্ষত রেখে)। গল্পটি একটু ছোট করে আবার চেষ্টা করুন।",
  };
}

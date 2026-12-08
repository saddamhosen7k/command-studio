import { describe, expect, it, vi } from "vitest";
import { dialoguesPreserved, enforceVideoLimit, VIDEO_LIMIT, VIDEO_PREFERRED } from "@/lib/video-prompt-utils";

describe("video prompt length and dialogue safety", () => {
  it("keeps an already-valid video prompt unchanged", async () => {
    const compress = vi.fn();
    const prompt = 'Maya: "আমি যাব।"';
    await expect(enforceVideoLimit(prompt, compress)).resolves.toEqual({ ok: true, video: prompt });
    expect(compress).not.toHaveBeenCalled();
  });

  it("compresses an oversized prompt while preserving exact Bengali dialogue and the 5000-character limit", async () => {
    const dialogue = 'Maya: "আমি যাব।"';
    const oversized = "x".repeat(VIDEO_LIMIT + 100) + dialogue;
    const compressed = `MASTER VISUAL LOCK: Maya. ${dialogue} ${"detail ".repeat(300)}`;
    const result = await enforceVideoLimit(oversized, async () => compressed);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.video.length).toBeLessThanOrEqual(VIDEO_LIMIT);
    expect(result.video).toContain(dialogue);
    expect(result.video.length).toBeLessThanOrEqual(VIDEO_PREFERRED);
  });

  it("preserves quoted dialogue in languages other than Bengali", async () => {
    const dialogue = 'Maya: “I will come back.”';
    const original = "x".repeat(VIDEO_LIMIT + 10) + dialogue;
    const compressed = `MASTER LOCK. ${dialogue} ${"detail ".repeat(20)}`;
    const result = await enforceVideoLimit(original, async () => compressed);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.video).toContain(dialogue);
  });

  it("never accepts a compressed prompt that drops the original Bengali dialogue", async () => {
    const dialogue = 'Maya: "আমি যাব।"';
    const oversized = "x".repeat(VIDEO_LIMIT + 10) + dialogue;
    const compress = vi.fn().mockResolvedValue("short prompt without dialogue");
    await expect(enforceVideoLimit(oversized, compress)).resolves.toEqual({
      ok: false,
      error: "ভিডিও প্রম্পট ৫০০০ অক্ষরের মধ্যে আনা যায়নি (সংলাপ অক্ষত রেখে)। গল্পটি একটু ছোট করে আবার চেষ্টা করুন।",
    });
    expect(compress).toHaveBeenCalledTimes(3);
    expect(dialoguesPreserved(oversized, "short prompt without dialogue")).toBe(false);
  });
});

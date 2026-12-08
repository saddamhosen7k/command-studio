import { describe, expect, it } from "vitest";
import { dialoguesPreserved, enforceVideoLimit } from "@/lib/video-prompt-utils";

describe("dialoguesPreserved", () => {
  const orig = 'Rahim says "কে আপনি?" then Karim says "আমি তোমার ভাই।"';
  it("accepts compressed text keeping every Bengali line", () => {
    expect(dialoguesPreserved(orig, 'R: "কে আপনি?" K: "আমি তোমার ভাই।"')).toBe(true);
  });
  it("rejects when punctuation of a line changes", () => {
    expect(dialoguesPreserved(orig, 'R: "কে আপনি" K: "আমি তোমার ভাই।"')).toBe(false);
  });
});


describe("enforceVideoLimit", () => {
  const dialog = '"কে আপনি?" "আমি তোমার ভাই।"';
  const big = dialog + "x".repeat(5004 - dialog.length);
  it("builds a 5004-char response", () => expect(big.length).toBe(5004));

  it("compresses a 5004-char prompt under the limit", async () => {
    const r = await enforceVideoLimit(big, async () => dialog + " short");
    expect(r).toEqual({ ok: true, video: dialog + " short" });
  });

  it("errors when all 3 attempts stay over the limit, never truncating", async () => {
    let calls = 0;
    const r = await enforceVideoLimit(big, async () => {
      calls++;
      return big + "y";
    });
    expect(r.ok).toBe(false);
    expect(calls).toBe(3);
  });

  it("rejects a short result that altered Bengali dialogue", async () => {
    const r = await enforceVideoLimit(big, async () => '"কে আপনি" "আমি তোমার ভাই।"');
    expect(r.ok).toBe(false);
  });

  it("counts whitespace and newlines: 5000 passes, 5001 does not", async () => {
    const at = "\n".repeat(5000);
    expect((await enforceVideoLimit(at, async () => null)).ok).toBe(true);
    expect((await enforceVideoLimit(at + " ", async () => null)).ok).toBe(false);
  });
});

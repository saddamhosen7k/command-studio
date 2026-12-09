import { describe, expect, it } from "vitest";
import {
  insertSceneBlocks,
  parseSceneBlocks,
  saveScenesWithPrompts,
  validateSceneBlocks,
} from "@/lib/scene-batch";
import type { CloudState, SyncScene } from "@/lib/sheets-sync";

const settings = { masterLock: "একই চরিত্র", duration: 10, ratio: "16:9" };

const scene = (story: string): SyncScene => ({
  story,
  referenceAssets: "",
  image: "",
  video: "",
  memory: "",
});

describe("explicit scene headings", () => {
  it.each([
    "Scene 01",
    "Screen 1",
    "Part 1",
    "স্কিন ১",
    "স্কীন ওয়ান",
    "স্ক্রিন ২",
    "স্কিন ওয়ান",
    "স্কিন টু",
    "পর্ব দুই",
    "দৃশ্য ১",
    "সিন দুই",
    "পার্ট ২",
    "Scene one",
    "## SCENE 01",
    "### Scene 02",
    "**Scene 01**",
    "**Scene Number:** 01",
    "দৃশ্য ০১",
  ])("supports %s without changing quoted dialogue", (label) => {
    const secondHeading = label.includes("02") ? "Scene 03" : "Scene 02";
    expect(
      parseSceneBlocks(`${label}: মিতু বলে, "কে আপনি?"
${secondHeading}:
আবির বলে, "আমি তোমার ভাই।"`),
    ).toEqual(['মিতু বলে, "কে আপনি?"', 'আবির বলে, "আমি তোমার ভাই।"']);
  });
  it("supports Markdown headings with inline story text and preserves the text", () => {
    expect(parseSceneBlocks("## SCENE 01: প্রথম অংশ\n### SCENE 02: দ্বিতীয় অংশ")).toEqual([
      "প্রথম অংশ",
      "দ্বিতীয় অংশ",
    ]);
  });
  it("keeps ordinary and ambiguous stories intact", () => {
    for (const text of [
      'মিতু বলে "Scene 1: শুরু করো।"',
      "Scene one day they meet.",
      "Scene unknown: কথা",
      "শুরু\nScene 1: গল্প",
      "Scene 1 arrives at home.",
    ])
      expect(parseSceneBlocks(text)).toEqual([text]);
  });
  it("a lone heading yields one scene and preserves content spacing", () => {
    expect(parseSceneBlocks('Scene 1:\n  মিতু: "কে আপনি?"  ')).toEqual(['  মিতু: "কে আপনি?"  ']);
  });
  it("supports 100 numeric blocks", () => {
    const blocks = parseSceneBlocks(
      Array.from({ length: 100 }, (_, i) => `Scene ${i + 1}: গল্প ${i + 1}`).join("\n"),
    );
    expect(blocks).toHaveLength(100);
    expect(blocks[99]).toBe("গল্প 100");
  });
  it("preserves CRLF and blank lines inside a story block exactly", () => {
    expect(
      parseSceneBlocks('Scene 1:\r\nমিতু: "কে আপনি?"\r\n\r\n  অপেক্ষা।\r\nScene 2: শেষ।'),
    ).toEqual(['মিতু: "কে আপনি?"\r\n\r\n  অপেক্ষা।', "শেষ।"]);
  });
  it("rejects a 12001 character block, but accepts 12000", () => {
    expect(validateSceneBlocks(["x".repeat(12000)], 0)).toBeNull();
    expect(validateSceneBlocks(["short", "x".repeat(12001)], 200)).toContain("Scene 202");
  });
  it("rejects empty labeled blocks", () => {
    expect(validateSceneBlocks(parseSceneBlocks("Scene 1:\nScene 2: গল্প"), 0)).toContain(
      "Scene 1",
    );
  });
});

describe("batch insertion and continuity", () => {
  it("carries the selected character profile IDs into every split scene", () => {
    const current = { ...scene("batch input"), characterIds: ["maya-id", "rimi-id"] };
    const inserted = insertSceneBlocks([current], 0, ["first", "second"]);
    expect(inserted.map((item) => item.characterIds)).toEqual([
      ["maya-id", "rimi-id"],
      ["maya-id", "rimi-id"],
    ]);
  });
  it("inserts at the active scene, preserves later data and any active outputs", () => {
    const before = scene("আগে");
    const current = { ...scene("batch input"), image: "old image", memory: "old ending" };
    const later = { ...scene("পরে"), video: "old video" };
    expect(insertSceneBlocks([before, current, later], 1, ["one", "two"])).toEqual([
      before,
      { ...scene("one"), command: "", status: "pending" },
      { ...scene("two"), command: "", status: "pending" },
      current,
      later,
    ]);
    expect(insertSceneBlocks([before, scene("batch input"), later], 1, ["one", "two"])).toEqual([
      before,
      { ...scene("one"), command: "", status: "pending" },
      { ...scene("two"), command: "", status: "pending" },
      later,
    ]);
  });

});

describe("manual bulk saves", () => {
  it("sequentially saves outputs, counts blanks and failures, blocks oversized videos beyond 200", async () => {
    const state: CloudState = {
      ...settings,
      scenes: Array.from({ length: 205 }, () => scene("draft")),
    };
    state.scenes[200] = { ...scene("one"), image: "image", video: "x".repeat(5000) };
    state.scenes[201] = { ...scene("two"), video: "x".repeat(5001) };
    state.scenes[202] = { ...scene("three"), image: "image" };
    state.scenes[203] = { ...scene("four"), video: "video" };
    const calls: number[] = [];
    let running = 0;
    const result = await saveScenesWithPrompts(
      state,
      async (index) => {
        expect(running).toBe(0);
        running++;
        calls.push(index + 1);
        await Promise.resolve();
        running--;
        return index !== 202;
      },
      () => {},
    );
    expect(calls).toEqual([201, 203, 204]);
    expect(result).toEqual({ succeeded: 2, failedScenes: [202, 203], skipped: 201 });
  });
});


import { describe, expect, it } from "vitest";
import { BACKUP_VERSION, makeBackup, parseBackup } from "@/lib/backup";

const scene = {
  story: "Maya enters the room.",
  command: "saved ChatGPT command",
  referenceAssets: "REF-CHAR-001",
  image: "image prompt",
  video: "video prompt",
  memory: "Maya stands by the door.",
  characterIds: ["profile-maya"],
  status: "filled" as const,
};

const profile = {
  id: "profile-maya",
  refId: "REF-CHAR-001",
  name: "Maya",
  role: "heroine",
  appearance: "Mustard salwar kameez",
  voice: "Warm medium-pitch voice",
  imageIds: ["image-maya"],
  createdAt: 1,
  updatedAt: 2,
};

describe("portable JSON backup", () => {
  it("exports version 4 with text-only character profiles and preserves project data", () => {
    const json = makeBackup({
      projectId: "spm-test-project-id",
      masterLock: "cinematic lock",
      voiceLock: "Maya: warm Bangladeshi voice",
      duration: 12,
      ratio: "16:9",
      scenes: [scene],
      characterIds: ["profile-maya"],
      characterLibrary: {
        profiles: [profile],
        images: [{ id: "image-maya", profileId: "profile-maya", name: "maya.png", type: "image/png", data: "AQID" }],
      },
    });

    const raw = JSON.parse(json);
    expect(raw.version).toBe(BACKUP_VERSION);
    expect(BACKUP_VERSION).toBe(4);
    expect(raw.characterLibrary.images).toEqual([]);
    expect(raw.characterLibrary.profiles[0].imageIds).toEqual([]);

    const result = parseBackup(json);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.projectId).toBe("spm-test-project-id");
    expect(result.data.scenes[0]?.characterIds).toEqual(["profile-maya"]);
    expect(result.data.scenes[0]?.command).toBe("saved ChatGPT command");
    expect(result.data.scenes[0]?.status).toBe("filled");
    expect(result.data.characterIds).toEqual(["profile-maya"]);
    expect(result.data.characterLibrary?.profiles[0]?.refId).toBe("REF-CHAR-001");
    expect(result.data.characterLibrary?.images).toEqual([]);
    expect(result.data.voiceLock).toContain("Bangladeshi");
  });

  it("still imports version 3 backups containing legacy image bytes", () => {
    const legacy = JSON.stringify({
      app: "story-prompt-maker",
      version: 3,
      masterLock: "old lock",
      voiceLock: "",
      duration: 10,
      ratio: "16:9",
      scenes: [{ story: "Old scene", image: "", video: "", memory: "", referenceAssets: "" }],
      characterLibrary: {
        profiles: [profile],
        images: [{ id: "image-maya", profileId: "profile-maya", name: "maya.png", type: "image/png", data: "AQID" }],
      },
    });
    const result = parseBackup(legacy);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.characterLibrary?.images[0]?.data).toBe("AQID");
  });

  it("still restores legacy version 1 backups without a character library", () => {
    const legacy = JSON.stringify({
      app: "story-prompt-maker",
      version: 1,
      masterLock: "old lock",
      voiceLock: "",
      duration: 10,
      ratio: "16:9",
      scenes: [{ story: "Old scene", image: "", video: "", memory: "", referenceAssets: "" }],
    });
    const result = parseBackup(legacy);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.masterLock).toBe("old lock");
    expect(result.data.characterLibrary).toBeUndefined();
  });

  it("restores Scene Memory longer than 500 characters without truncating it", () => {
    const longMemory = "Continuity detail. ".repeat(500);
    const backup = makeBackup({
      masterLock: "",
      voiceLock: "",
      duration: 10,
      ratio: "16:9",
      scenes: [{ ...scene, memory: longMemory }],
    });

    const result = parseBackup(backup);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.scenes[0]?.memory).toBe(longMemory);
    expect(result.data.scenes[0]?.memory.length).toBeGreaterThan(500);
  });

  it("rejects unsupported aspect ratios instead of restoring an invalid setting", () => {
    const invalid = makeBackup({
      masterLock: "",
      voiceLock: "",
      duration: 10,
      ratio: "4:3",
      scenes: [scene],
    });
    const result = parseBackup(invalid);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Aspect Ratio");
  });

  it("rejects whitespace and unsupported aspect ratios", () => {
    for (const ratio of ["   ", "4:3"]) {
      const result = parseBackup(makeBackup({ masterLock: "", voiceLock: "", duration: 10, ratio, scenes: [scene] }));
      expect(result.ok).toBe(false);
    }
  });

  it("rejects unsupported video durations", () => {
    for (const duration of [0, 7, 30, 10.5, Number.NaN]) {
      const raw = { app: "story-prompt-maker", version: 4, duration, ratio: "16:9", scenes: [scene] };
      const result = parseBackup(JSON.stringify(raw));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toContain("Duration");
    }
  });

  it("accepts each supported aspect ratio", () => {
    for (const ratio of ["16:9", "9:16", "1:1"]) {
      const result = parseBackup(makeBackup({
        masterLock: "",
        voiceLock: "",
        duration: 10,
        ratio,
        scenes: [scene],
      }));
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.ratio).toBe(ratio);
    }
  });

  it("rejects duplicate internal Character IDs even when REF-IDs differ", () => {
    const duplicate = { ...profile, id: "profile-maya-2", refId: "REF-CHAR-002", name: "Rimi" };
    const raw = { app: "story-prompt-maker", version: 4, duration: 10, ratio: "16:9", scenes: [scene], characterLibrary: { profiles: [profile, duplicate], images: [] } };
    const result = parseBackup(JSON.stringify(raw));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Internal Character ID");
  });

  it("rejects duplicate Character REF-IDs", () => {
    const duplicate = { ...profile, id: "profile-maya-2", name: "Rimi", refId: "ref-char-001" };
    const raw = { app: "story-prompt-maker", version: 4, duration: 10, ratio: "16:9", scenes: [scene], characterLibrary: { profiles: [profile, duplicate], images: [] } };
    const result = parseBackup(JSON.stringify(raw));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("REF-ID");
  });

  it("rejects malformed character image records", () => {
    const malformed = {
      app: "story-prompt-maker",
      version: 3,
      scenes: [scene],
      characterLibrary: { profiles: [], images: [{ id: "bad" }] },
    };
    const result = parseBackup(JSON.stringify(malformed));
    expect(result.ok).toBe(false);
  });
});

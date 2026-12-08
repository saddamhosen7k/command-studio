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

  it("rejects a backup with Scene Memory over 500 characters instead of truncating it", () => {
    const oversized = JSON.stringify({
      app: "story-prompt-maker",
      version: 4,
      masterLock: "",
      voiceLock: "",
      duration: 10,
      ratio: "16:9",
      scenes: [{ story: "Scene", image: "", video: "", memory: "x".repeat(501), referenceAssets: "" }],
    });
    const result = parseBackup(oversized);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("Scene 1");
    expect(result.error).toContain("৫০০");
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

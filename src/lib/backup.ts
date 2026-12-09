import { VIDEO_LIMIT } from "./video-prompt-utils";
import type { CharacterLibraryBackup, CharacterProfile } from "./character-library";

export const BACKUP_VERSION = 4;
export type BackupScene = {
  story: string;
  command: string;
  referenceAssets: string;
  image: string;
  video: string;
  memory: string;
  characterIds?: string[];
  status?: "pending" | "filled" | "saved";
};
export type BackupData = {
  projectId?: string;
  masterLock: string;
  voiceLock: string;
  duration: number;
  ratio: string;
  scenes: BackupScene[];
  characterIds?: string[];
  characterLibrary?: CharacterLibraryBackup;
};

export function makeBackup(data: BackupData): string {
  const textOnlyLibrary = data.characterLibrary
    ? {
        profiles: data.characterLibrary.profiles.map((profile) => ({ ...profile, imageIds: [] })),
        images: [],
      }
    : undefined;
  return JSON.stringify(
    {
      app: "story-prompt-maker",
      version: BACKUP_VERSION,
      savedAt: new Date().toISOString(),
      ...data,
      ...(textOnlyLibrary ? { characterLibrary: textOnlyLibrary } : {}),
    },
    null,
    2,
  );
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

export type RestoreResult =
  | { ok: true; data: BackupData; droppedVideos: number[] }
  | { ok: false; error: string };

/** Validates a backup file. Videos over the limit are cleared (never truncated) and reported. */
export function parseBackup(text: string): RestoreResult {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { ok: false, error: "ফাইলটি সঠিক JSON নয়।" };
  }
  if (!raw || raw["app"] !== "story-prompt-maker" || typeof raw["version"] !== "number")
    return { ok: false, error: "এটি Story Command Studio-এর Backup ফাইল নয়।" };
  if (raw["version"] < 1) return { ok: false, error: "এই Backup সংস্করণ সমর্থিত নয়।" };
  if (raw["version"] > BACKUP_VERSION)
    return { ok: false, error: "এই Backup নতুন সংস্করণের — খোলা যাচ্ছে না।" };
  const scenesRaw = raw["scenes"];
  if (!Array.isArray(scenesRaw) || scenesRaw.length === 0)
    return { ok: false, error: "Backup-এ কোনো Scene নেই।" };
  const droppedVideos: number[] = [];
  const scenes = scenesRaw.map((item, i) => {
    const sc = (item ?? {}) as Record<string, unknown>;
    let video = str(sc["video"]);
    if (video.length > VIDEO_LIMIT) {
      droppedVideos.push(i + 1);
      video = "";
    }
    const status: BackupScene["status"] =
      sc["status"] === "filled" || sc["status"] === "saved" ? sc["status"] : "pending";
    return {
      story: str(sc["story"]),
      command: str(sc["command"]),
      referenceAssets: str(sc["referenceAssets"]),
      image: str(sc["image"]),
      video,
      memory: str(sc["memory"]),
      ...(Array.isArray(sc["characterIds"]) ? { characterIds: sc["characterIds"].filter((id): id is string => typeof id === "string") } : {}),
      status,
    };
  });
  let characterLibrary: CharacterLibraryBackup | undefined;
  const libraryRaw = raw["characterLibrary"];
  if (libraryRaw !== undefined) {
    if (!libraryRaw || typeof libraryRaw !== "object") {
      return { ok: false, error: "Character Library Backup-এর গঠন সঠিক নয়।" };
    }
    const library = libraryRaw as Record<string, unknown>;
    if (!Array.isArray(library["profiles"]) || !Array.isArray(library["images"]) ||
        library["profiles"].length > 100 || library["images"].length > 500) {
      return { ok: false, error: "Character Library Backup-এর তথ্য সঠিক নয় বা সীমার বেশি।" };
    }
    const profiles = library["profiles"] as unknown[];
    const images = library["images"] as unknown[];
    if (profiles.some((item) => {
      if (!item || typeof item !== "object") return true;
      const profile = item as Record<string, unknown>;
      return typeof profile["id"] !== "string" ||
        typeof profile["refId"] !== "string" ||
        typeof profile["name"] !== "string" ||
        typeof profile["role"] !== "string" ||
        typeof profile["appearance"] !== "string" ||
        typeof profile["voice"] !== "string" ||
        !Array.isArray(profile["imageIds"]) ||
        typeof profile["createdAt"] !== "number" ||
        typeof profile["updatedAt"] !== "number";
    })) {
      return { ok: false, error: "Backup-এ কোনো চরিত্রের তথ্য অসম্পূর্ণ।" };
    }
    const profileIds = profiles.map((item) => (item as Record<string, unknown>)["id"] as string);
    if (new Set(profileIds).size !== profileIds.length || profileIds.some((id) => !id.trim())) {
      return { ok: false, error: "Backup-এ Duplicate বা খালি Character ID পাওয়া গেছে। প্রতিটি Character-এর Internal ID আলাদা হতে হবে।" };
    }
    const refIds = profiles.map((item) => ((item as Record<string, unknown>)["refId"] as string).trim().toUpperCase());
    if (refIds.some((id) => !id) || new Set(refIds).size !== refIds.length) {
      return { ok: false, error: "Backup-এ Duplicate বা খালি REF-ID পাওয়া গেছে। প্রতিটি Character-এর REF-ID আলাদা করুন।" };
    }
    if (images.some((item) => !item || typeof item !== "object" ||
      typeof (item as Record<string, unknown>)["id"] !== "string" ||
      typeof (item as Record<string, unknown>)["profileId"] !== "string" ||
      typeof (item as Record<string, unknown>)["data"] !== "string" ||
      typeof (item as Record<string, unknown>)["type"] !== "string")) {
      return { ok: false, error: "Backup-এ কোনো Reference ছবির তথ্য অসম্পূর্ণ।" };
    }
    const imageRecords = images as CharacterLibraryBackup["images"];
    const imageIds = imageRecords.map((image) => image.id);
    if (new Set(imageIds).size !== imageIds.length || imageIds.some((id) => !id.trim()) ||
        imageRecords.some((image) => !profileIds.includes(image.profileId))) {
      return { ok: false, error: "Backup-এ Duplicate Image ID অথবা অজানা Character-এর সঙ্গে যুক্ত ছবি পাওয়া গেছে।" };
    }
    const totalImageData = imageRecords.reduce((total, image) => total + image.data.length, 0);
    if (imageRecords.some((image) => image.data.length > 20_000_000 ||
        !/^[A-Za-z0-9+/]*={0,2}$/.test(image.data) || !image.type.startsWith("image/")) ||
        totalImageData > 100_000_000) {
      return { ok: false, error: "Backup-এর Reference ছবি অবৈধ বা নির্ধারিত আকারের বেশি।" };
    }
    characterLibrary = {
      profiles: profiles as CharacterProfile[],
      images: imageRecords,
    };
  }
  const rawRatio = raw["ratio"];
  const supportedRatios = ["16:9", "9:16", "1:1"];
  const normalizedRatio = typeof rawRatio === "string" ? rawRatio.trim() : rawRatio;
  if (rawRatio !== undefined && (typeof normalizedRatio !== "string" || !supportedRatios.includes(normalizedRatio))) {
    return { ok: false, error: "Backup-এর Aspect Ratio সঠিক নয়। 16:9, 9:16 অথবা 1:1 ব্যবহার করুন।" };
  }
  const supportedDurations = [6, 8, 10, 12, 15, 20, 22];
  const duration = raw["duration"] === undefined ? 10 : raw["duration"];
  if (typeof duration !== "number" || !Number.isInteger(duration) || !supportedDurations.includes(duration)) {
    return { ok: false, error: "Backup-এর Video Duration সঠিক নয়। 6, 8, 10, 12, 15, 20 অথবা 22 seconds ব্যবহার করুন।" };
  }
  return {
    ok: true,
    droppedVideos,
    data: {
      ...(typeof raw["projectId"] === "string" && raw["projectId"].trim() ? { projectId: raw["projectId"] } : {}),
      masterLock: str(raw["masterLock"]),
      voiceLock: str(raw["voiceLock"]),
      duration,
      ratio: typeof normalizedRatio === "string" ? normalizedRatio : "16:9",
      scenes,
      ...(Array.isArray(raw["characterIds"]) ? { characterIds: raw["characterIds"].filter((id): id is string => typeof id === "string") } : {}),
      ...(characterLibrary ? { characterLibrary } : {}),
    },
  };
}

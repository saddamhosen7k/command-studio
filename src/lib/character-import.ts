import type { CharacterProfile } from "./character-library";
export const PROFILE_FIELDS = [
  ["characterId", "Character ID"], ["role", "Role"], ["gender", "Gender"], ["appearance", "Appearance"], ["faceLock", "Face Lock"],
  ["ageLock", "Age Lock"], ["hair", "Hair"], ["skin", "Skin"], ["body", "Body"],
  ["height", "Height"], ["outfitLock", "Outfit Lock"], ["wardrobe", "Wardrobe"],
  ["accessories", "Accessories"], ["personality", "Personality"],
  ["bodyLanguage", "Body Language"], ["characterLock", "Character Lock"],
  ["bodyPositionLock", "Body / Position Lock"], ["voice", "Voice Lock"],
] as const;
type FieldKey = (typeof PROFILE_FIELDS)[number][0];
export type ImportedProfile = { refId: string; name: string } & Partial<Record<FieldKey, string>>;
const KEY_ALIASES: Record<string, FieldKey | "name" | "refId"> = {
  name: "name", "character name": "name", "character id": "characterId", "ref-id": "refId", "ref id": "refId", refid: "refId",
  role: "role", gender: "gender", sex: "gender", appearance: "appearance", face: "faceLock", "face lock": "faceLock",
  age: "ageLock", "age lock": "ageLock", hair: "hair", "hair lock": "hair",
  skin: "skin", "skin appearance": "skin", body: "body", "body lock": "body",
  height: "height", wardrobe: "wardrobe", outfit: "wardrobe", "outfit lock": "outfitLock",
  "wardrobe lock": "outfitLock", accessories: "accessories", personality: "personality",
  "body language": "bodyLanguage", "character lock": "characterLock",
  "body position lock": "bodyPositionLock", "body / position lock": "bodyPositionLock", "body & position lock": "bodyPositionLock",
  "voice lock": "voice", voice: "voice",
};
const SEPARATOR = /^\s*(?:={2,}\s*CHARACTER\s*={2,}|-{3,}|\[CHARACTER\])\s*$/i;
const REF_PATTERN = /^REF-[A-Z0-9][A-Z0-9-]*$/;
export type ProfileParseResult = { profiles: ImportedProfile[]; rejected: string[] };
export function parseCharacterProfiles(text: string): ProfileParseResult {
  const fence = String.fromCharCode(96, 96, 96);
  const body = text.replace(/^\s*\[CHARACTER_PROFILES\]\s*$/im, "").split(fence).join("");
  const blocks: string[][] = [[]];
  for (const line of body.split(/\r?\n/)) {
    if (SEPARATOR.test(line)) blocks.push([]);
    else blocks[blocks.length - 1]?.push(line);
  }
  const profiles: ImportedProfile[] = [];
  const rejected: string[] = [];
  blocks.forEach((lines, blockIndex) => {
    const fields: Record<string, string> = {};
    let current: string | null = null;
    for (const line of lines) {
      const match = /^\s*[-*]?\s*([A-Za-z][A-Za-z &/-]*?)\s*:\s*(.*)$/.exec(line);
      const key = match ? KEY_ALIASES[(match[1] ?? "").trim().toLowerCase()] : undefined;
      if (match && key) { current = key; fields[key] = (match[2] ?? "").trim(); }
      else if (current && line.trim()) fields[current] = ((fields[current] ?? "") + "\n" + line.trim()).trim();
    }
    if (!Object.keys(fields).length) return;
    const refId = (fields["refId"] ?? "").trim().toUpperCase();
    const name = (fields["name"] ?? "").trim();
    if (!name || !REF_PATTERN.test(refId)) {
      rejected.push("Block " + (blockIndex + 1) + ": Name ও সঠিক REF-ID (যেমন REF-CHAR-001) দরকার।");
      return;
    }
    const profile: ImportedProfile = { refId, name };
    for (const [key] of PROFILE_FIELDS) { const value = fields[key]; if (value) profile[key] = value; }
    profiles.push(profile);
  });
  const refIdCounts = new Map<string, number>();
  for (const profile of profiles) {
    const normalized = profile.refId.trim().toUpperCase();
    refIdCounts.set(normalized, (refIdCounts.get(normalized) ?? 0) + 1);
  }
  const duplicateRefIds = new Set(
    [...refIdCounts.entries()].filter(([, count]) => count > 1).map(([refId]) => refId),
  );
  const safeProfiles = profiles.filter((profile) => !duplicateRefIds.has(profile.refId.trim().toUpperCase()));
  for (const refId of duplicateRefIds) {
    rejected.push(`REF-ID ${refId} একাধিকবার এসেছে। Duplicate block-গুলো Import করা হয়নি; প্রতিটি Character-এর জন্য আলাদা REF-ID দিন।`);
  }
  return { profiles: safeProfiles, rejected };
}
export type UpsertResult = { profiles: CharacterProfile[]; changed: CharacterProfile[]; added: number; updated: number };
export function upsertProfilesByRefId(existing: CharacterProfile[], incoming: ImportedProfile[], now: number, makeId: () => string): UpsertResult {
  const profiles = [...existing];
  const changed: CharacterProfile[] = [];
  let added = 0;
  let updated = 0;
  for (const item of incoming) {
    const index = profiles.findIndex((p) => p.refId.toUpperCase() === item.refId);
    const base = index >= 0 ? profiles[index] : undefined;
    const next: CharacterProfile = base
      ? { ...base, ...item, updatedAt: now }
      : { id: makeId(), appearance: "", voice: "", role: "", imageIds: [], createdAt: now, ...item, updatedAt: now };
    if (index >= 0) { profiles[index] = next; updated += 1; }
    else { profiles.push(next); added += 1; }
    changed.push(next);
  }
  return { profiles, changed, added, updated };
}

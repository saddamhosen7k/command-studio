import { describe, expect, it } from "vitest";
import { parseCharacterProfiles, upsertProfilesByRefId } from "@/lib/character-import";
import type { CharacterProfile } from "@/lib/character-library";

describe("character bulk import", () => {
  it("parses complete text-only character and voice profiles", () => {
    const result = parseCharacterProfiles([
      "[CHARACTER_PROFILES]",
      "REF-ID: REF-CHAR-001",
      "Character Name: Maya",
      "Role: Main character",
      "Face Lock: Oval face and dark eyes",
      "Age Lock: Adult, approximately 24",
      "Hair: Long black hair",
      "Skin: Warm brown",
      "Body: Slim build",
      "Height: Average height",
      "Outfit Lock: Mustard salwar kameez",
      "Accessories: Gold earrings",
      "Personality: Brave and kind",
      "Body Language: Calm posture",
      "Body / Position Lock: Natural standing posture",
      "Voice Lock: Warm Bangladeshi Bengali voice",
      "=== CHARACTER ===",
      "REF-ID: REF-CHAR-002",
      "Character Name: Rimi",
      "Role: Friend",
      "Voice Lock: Bright medium-pitch voice",
    ].join("\n"));

    expect(result.rejected).toEqual([]);
    expect(result.profiles).toHaveLength(2);
    expect(result.profiles[0]).toMatchObject({
      refId: "REF-CHAR-001",
      name: "Maya",
      faceLock: "Oval face and dark eyes",
      ageLock: "Adult, approximately 24",
      outfitLock: "Mustard salwar kameez",
      bodyPositionLock: "Natural standing posture",
      voice: "Warm Bangladeshi Bengali voice",
    });
  });

  it("updates an existing REF-ID without creating a duplicate and preserves omitted fields", () => {
    const existing: CharacterProfile[] = [{
      id: "maya-existing",
      refId: "REF-CHAR-001",
      name: "Maya",
      role: "Old role",
      appearance: "Existing appearance",
      voice: "Existing voice lock",
      imageIds: [],
      createdAt: 1,
      updatedAt: 1,
    }];
    const incoming = parseCharacterProfiles([
      "REF-ID: ref-char-001",
      "Character Name: Maya",
      "Role: Updated role",
      "Face Lock: Same face",
    ].join("\n")).profiles;

    const result = upsertProfilesByRefId(existing, incoming, 10, () => "new-id");
    expect(result.profiles).toHaveLength(1);
    expect(result.added).toBe(0);
    expect(result.updated).toBe(1);
    expect(result.profiles[0]).toMatchObject({
      id: "maya-existing",
      role: "Updated role",
      faceLock: "Same face",
      voice: "Existing voice lock",
      appearance: "Existing appearance",
    });
  });

  it("rejects every block that reuses a REF-ID within the same import", () => {
    const result = parseCharacterProfiles([
      "REF-ID: REF-CHAR-001",
      "Character Name: First",
      "=== CHARACTER ===",
      "REF-ID: ref-char-001",
      "Character Name: Second",
      "=== CHARACTER ===",
      "REF-ID: REF-CHAR-002",
      "Character Name: Third",
    ].join("\n"));

    expect(result.profiles.map((profile) => profile.name)).toEqual(["Third"]);
    expect(result.rejected).toHaveLength(1);
    expect(result.rejected[0]).toContain("REF-CHAR-001");
  });

  it("rejects profiles without a valid REF-ID", () => {
    const result = parseCharacterProfiles("Character Name: No Ref\nRole: Test");
    expect(result.profiles).toEqual([]);
    expect(result.rejected).toHaveLength(1);
  });
});

import { describe, expect, it } from "vitest";
import { buildChatGPTCommand } from "@/lib/chatgpt-prompt-command";

describe("ChatGPT prompt command", () => {
  const scene = {
    story: 'রাহিম: "তুমি কোথায় ছিলে?"',
    referenceAssets: "REF-CHAR-001 — Rahim",
    image: "Previous image prompt",
    video: "Previous video and audio prompt",
    memory: "রাহিম দরজার পাশে দাঁড়িয়ে আছে।",
    characterIds: ["rahim-id"],
  };

  it("includes the current scene, full story context, locks, duration, ratio and Maker global rules", () => {
    const command = buildChatGPTCommand({
      scenes: [
        {
          story: "রাহিম বাড়ির পথে হাঁটছে।",
          memory: "রাহিম বাড়ির গেটের সামনে।",
        },
        scene,
      ],
      activeIndex: 1,
      masterLock: "Rahim is 30, same face, white panjabi.",
      voiceLock: "Rahim: warm adult male Bangladeshi voice.",
      duration: 12,
      ratio: "16:9",
      characters: [{
        id: "rahim-id",
        refId: "REF-CHAR-001",
        name: "Rahim",
        role: "main character",
        appearance: "30 years old; white panjabi; same face and body.",
        voice: "warm medium-pitch voice",
      }],
    });

    expect(command).toContain("Screen 02");
    expect(command).toContain("THIS IS A TEXT-ONLY TASK");
    expect(command).toContain("do not call image/video tools");
    expect(command).toContain("রাহিম: \"তুমি কোথায় ছিলে?\"");
    expect(command).toContain("PREVIOUS SCENE ENDING MEMORY");
    expect(command).toContain("Rahim is 30, same face, white panjabi.");
    expect(command).toContain("REF-CHAR-001 — Rahim");
    expect(command).toContain("12 seconds");
    expect(command).toContain("16:9");
    expect(command).toContain("CURRENT SCENE REFERENCE ASSETS");
    expect(command).toContain("REF-CHAR-001 — Rahim");
    expect(command).toContain("STORY COMMAND STUDIO GLOBAL RULES");
    expect(command).toContain("[IMAGE_PROMPT]");
    expect(command).toContain("[REFERENCE_ASSETS]");
    expect(command).toContain("[IMAGE_PROMPT]");
    expect(command).toContain("[VIDEO_AUDIO_PROMPT]");
    expect(command).toContain("[SCENE_MEMORY]");
    expect(command).toContain("There is NO fixed character limit for SCENE_MEMORY");
    expect(command).not.toContain("at most 500 characters for the NEXT Scene");
    expect(command).toContain("HARD MAXIMUM: 5,000 characters total");
    expect(command).not.toContain("বাংলা Scene Description");
  });

  it("does not fabricate missing lock details or reference characters", () => {
    const command = buildChatGPTCommand({
      scenes: [{ story: "মায়া ঘরে প্রবেশ করে।" }],
      activeIndex: 0,
      masterLock: "",
      voiceLock: "",
      duration: 10,
      ratio: "9:16",
      characters: [],
    });

    expect(command).toContain("No story-wide Character Library profiles are selected");
    expect(command).toContain("Never fabricate an age");
    expect(command).not.toContain("## MASTER VISUAL LOCK — USER-SUPPLIED GLOBAL LOCK");
    expect(command).not.toContain("## GLOBAL VOICE LOCK — USER-SUPPLIED");
    expect(command).toContain("FIRST SCENE");
  });

  it("uses optional explicit character lock fields only when provided", () => {
    const command = buildChatGPTCommand({
      scenes: [{
        story: "মায়া দরজার পাশে দাঁড়িয়ে আছে।",
        characterIds: ["maya"],
      }],
      activeIndex: 0,
      masterLock: "Live-action, realistic.",
      voiceLock: "",
      duration: 8,
      ratio: "1:1",
      characters: [{
        id: "maya",
        refId: "REF-MAYA",
        name: "Maya",
        appearance: "Mustard-yellow salwar kameez.",
        voice: "",
        faceLock: "Match reference face exactly.",
        outfitLock: "Mustard salwar kameez, green dupatta.",
      }],
    });

    expect(command).toContain("## FACE LOCK");
    expect(command).toContain("Match reference face exactly.");
    expect(command).toContain("## OUTFIT LOCK");
    expect(command).toContain("Mustard salwar kameez, green dupatta.");
    expect(command).not.toContain("## AGE LOCK");
  });

  it("uses the story-wide selected pool but instructs the model to include only the current-scene cast", () => {
    const command = buildChatGPTCommand({
      scenes: [
        { story: "Maya and Rimi are at the village home." },
        { story: 'Maya says: "Come with me."', characterIds: [] },
      ],
      activeIndex: 1,
      masterLock: "Requested visual style: stylized 3D animation.",
      voiceLock: "Maya has a special soft alto voice lock.",
      duration: 8,
      ratio: "9:16",
      selectedCharacterIds: ["maya-id", "rimi-id"],
      characters: [
        { id: "maya-id", refId: "REF-MAYA", name: "Maya", appearance: "Human woman; green scarf.", voice: "Warm alto." },
        { id: "rimi-id", refId: "REF-RIMI", name: "Rimi", appearance: "Human woman; blue scarf.", voice: "Bright mezzo." },
      ],
    });

    expect(command).toContain("STORY-WIDE SELECTED CHARACTER LIBRARY");
    expect(command).toContain("REF-MAYA");
    expect(command).toContain("REF-RIMI");
    expect(command).toContain("physically visible, speaking or directly participating");
    expect(command).toContain("Voice priority");
    expect(command).toContain("Visual Style: Universal.");
    expect(command).toContain("stylized 3D animation.");
    expect(command).toContain("[VIDEO_AUDIO_PROMPT]");
    expect(command).not.toContain("Default to ultra-photorealistic live-action cinema");
  });

  it("does not expose profiles outside the story-wide selected collection", () => {
    const command = buildChatGPTCommand({
      scenes: [{ story: "Maya enters the room." }],
      activeIndex: 0,
      masterLock: "",
      voiceLock: "",
      duration: 6,
      ratio: "1:1",
      selectedCharacterIds: ["maya-id"],
      characters: [
        { id: "maya-id", refId: "REF-MAYA", name: "Maya", appearance: "Green scarf." },
        { id: "other-id", refId: "REF-OTHER", name: "Other", appearance: "Red coat." },
      ],
    });

    expect(command).toContain("REF-MAYA");
    expect(command).not.toContain("REF-OTHER");
  });

  it("keeps dialogue language-neutral unless the source or Voice Lock specifies a language", () => {
    const command = buildChatGPTCommand({
      scenes: [{ story: 'Mira says: “I will return.”' }],
      activeIndex: 0,
      masterLock: "",
      voiceLock: "",
      duration: 10,
      ratio: "16:9",
      characters: [],
    });
    expect(command).toContain("Preserve every dialogue line verbatim and attribute it to its exact speaker.");
    expect(command).toContain("Never assume Bengali or any accent");
  });


  it("enforces permanent identity, outfit, character presence, object, blocking and dialogue-target continuity", () => {
    const command = buildChatGPTCommand({
      scenes: [{ story: 'Tuki says to Mulai: "এক মিনিট! মুলাই, তুমি খাইছো?" Tuki walks to Mulai. A burger stays on the table.' }],
      activeIndex: 0,
      masterLock: "Stable visual style.",
      voiceLock: "",
      duration: 12,
      ratio: "16:9",
      selectedCharacterIds: ["tuki", "mulai"],
      characters: [
        { id: "tuki", refId: "REF-CHAR-001", name: "Tuki", outfitLock: "Yellow cotton shirt, blue embroidered sleeves, two gold bangles.", hair: "Short black hair." },
        { id: "mulai", refId: "REF-CHAR-004", name: "Mulai", outfitLock: "Green vest." },
      ],
    });

    expect(command).toContain("PERMANENT CHARACTER, OBJECT, SPATIAL AND DIALOGUE CONTINUITY CONTRACT");
    expect(command).toContain("One REF-ID = exactly one character instance");
    expect(command).toContain("canonical immutable outfit specification");
    expect(command).toContain("unique scene-local label");
    expect(command).toContain("start position → path/waypoint → final stop position");
    expect(command).toContain("Before the first spoken word");
    expect(command).toContain("speaker → named/intended addressee");
    expect(command).toContain("Previous Scene Ending Memory is the authoritative starting state");
    expect(command).toContain("deterministic frame-level control");
    expect(command).toContain("HARD MAXIMUM: 5,000 characters total");
  });

  it("automatically includes universal scene planning, temporary cast and reference separation rules", () => {
    const command = buildChatGPTCommand({
      scenes: [{ story: "Scene 01: Permanent hero and a one-scene waiter enter. The previous final frame continues the table layout." }],
      activeIndex: 0,
      masterLock: "Stylized 3D.",
      voiceLock: "Bangladeshi Bengali.",
      duration: 15,
      ratio: "9:16",
      characters: [],
    });
    expect(command).toContain("UNIVERSAL SCENE PLANNING, REFERENCE MAP AND TEMPORARY CAST SYSTEM");
    expect(command).toContain("TEMPORARY — SCENE 06 ONLY — NO PERMANENT REF-ID");
    expect(command).toContain("Character Reference controls character identity and design");
    expect(command).toContain("REQUIRED — USER MUST ATTACH PREVIOUS SCENE FINAL FRAME");
    expect(command).toContain("Do not ask the user follow-up questions");
    expect(command).toContain("SOURCE AUTHORITY BY DOMAIN");
  });

  it("rejects an empty current scene", () => {
    expect(() => buildChatGPTCommand({
      scenes: [{ story: "   " }],
      activeIndex: 0,
      masterLock: "",
      voiceLock: "",
      duration: 10,
      ratio: "16:9",
      characters: [],
    })).toThrow("বর্তমান Scene-এর গল্প খালি");
  });
});

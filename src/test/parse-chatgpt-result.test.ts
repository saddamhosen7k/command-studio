import { describe, expect, it } from "vitest";
import { parseChatGPTResult } from "@/lib/parse-chatgpt-result";

describe("ChatGPT Result parser", () => {
  it("parses the current VIDEO_AUDIO_PROMPT tag into the active video field", () => {
    const result = parseChatGPTResult([
      "[REFERENCE_ASSETS]", "REF-MIRA", "[IMAGE_PROMPT]", "An image.",
      "[VIDEO_AUDIO_PROMPT]", "A 15-second video with sound.", "[SCENE_MEMORY]", "Mira exits.",
    ].join("\n"));
    expect(result).toEqual({
      referenceAssets: "REF-MIRA",
      image: "An image.",
      video: "A 15-second video with sound.",
      memory: "Mira exits.",
      found: ["[REFERENCE_ASSETS]", "[IMAGE_PROMPT]", "[VIDEO_AUDIO_PROMPT]", "[SCENE_MEMORY]"],
    });
  });

  it("accepts the legacy VIDEO_PROMPT tag and canonicalizes its found marker", () => {
    const result = parseChatGPTResult([
      "[REFERENCE_ASSETS]", "REF-MIRA", "[IMAGE_PROMPT]", "An image.",
      "[VIDEO_PROMPT]", "Legacy video prompt.", "[SCENE_MEMORY]", "Mira exits.",
    ].join("\n"));
    expect(result.video).toBe("Legacy video prompt.");
    expect(result.found).toContain("[VIDEO_AUDIO_PROMPT]");
  });

  it("keeps the current video block separate if a legacy alias also appears later", () => {
    const result = parseChatGPTResult([
      "[VIDEO_AUDIO_PROMPT]Current prompt.",
      "[VIDEO_PROMPT]Legacy duplicate.",
      "[SCENE_MEMORY]Ending.",
    ].join("\n"));
    expect(result.video).toBe("Current prompt.");
    expect(result.memory).toBe("Ending.");
  });

  it("ignores unknown tags and does not invent missing sections", () => {
    expect(parseChatGPTResult("[IMAGE_PROMPT]Only image output." )).toEqual({
      image: "Only image output.",
      found: ["[IMAGE_PROMPT]"],
    });
  });

  it("removes one surrounding Markdown code fence", () => {
    const result = parseChatGPTResult("```text\n[VIDEO_PROMPT]A video.\n[SCENE_MEMORY]End.\n```");
    expect(result.video).toBe("A video.");
    expect(result.memory).toBe("End.");
  });
});

export type ParsedChatGPTResult = {
  referenceAssets?: string;
  image?: string;
  video?: string;
  memory?: string;
  found: string[];
};

type SectionKey = "referenceAssets" | "image" | "video" | "memory";
type SectionMarker = { marker: string; key: SectionKey; canonical: string };

const SECTION_MARKERS: SectionMarker[] = [
  { marker: "[REFERENCE_ASSETS]", key: "referenceAssets", canonical: "[REFERENCE_ASSETS]" },
  { marker: "[IMAGE_PROMPT]", key: "image", canonical: "[IMAGE_PROMPT]" },
  { marker: "[VIDEO_AUDIO_PROMPT]", key: "video", canonical: "[VIDEO_AUDIO_PROMPT]" },
  // Backwards-compatible alias used by older Prompt Maker responses.
  { marker: "[VIDEO_PROMPT]", key: "video", canonical: "[VIDEO_AUDIO_PROMPT]" },
  { marker: "[SCENE_MEMORY]", key: "memory", canonical: "[SCENE_MEMORY]" },
];

/** Parses current and legacy tagged results without changing existing field content. */
export function parseChatGPTResult(input: string): ParsedChatGPTResult {
  const text = input.trim().replace(/^```[^\r\n]*\r?\n/, "").replace(/\r?\n```\s*$/, "");
  const matches = SECTION_MARKERS.flatMap((section) => {
    const indices: number[] = [];
    let from = 0;
    while (true) {
      const index = text.indexOf(section.marker, from);
      if (index < 0) break;
      indices.push(index);
      from = index + section.marker.length;
    }
    return indices.map((index) => ({ ...section, index }));
  }).sort((a, b) => a.index - b.index);

  const result: ParsedChatGPTResult = { found: [] };
  const hasCurrentVideoMarker = matches.some((item) => item.marker === "[VIDEO_AUDIO_PROMPT]");

  for (let index = 0; index < matches.length; index += 1) {
    const current = matches[index];
    if (!current) continue;
    if (current.key === "video" && hasCurrentVideoMarker && current.marker === "[VIDEO_PROMPT]") continue;
    if (result[current.key] !== undefined) continue;

    const start = current.index + current.marker.length;
    const next = matches.find((item) => item.index > current.index);
    const value = text.slice(start, next?.index ?? text.length).trim();
    if (!value) continue;

    result[current.key] = value;
    result.found.push(current.canonical);
  }
  return result;
}

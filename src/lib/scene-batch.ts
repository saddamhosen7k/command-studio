import type { CloudState, SyncScene } from "./sheets-sync";
import { VIDEO_LIMIT } from "./video-prompt-utils";

const writtenNumbers = new Set([
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen",
  "eighteen", "nineteen", "twenty", "ওয়ান", "ওয়ান", "টু", "থ্রি", "ফোর",
  "ফাইভ", "সিক্স", "সেভেন", "এইট", "নাইন", "টেন", "এক", "দুই", "তিন",
  "চার", "পাঁচ", "ছয়", "ছয়", "সাত", "আট", "নয়", "নয়", "দশ", "এগারো",
  "বারো", "তেরো", "চৌদ্দ", "চোদ্দ", "পনেরো", "ষোলো", "ষোল", "সতেরো",
  "আঠারো", "উনিশ", "বিশ",
]);

/**
 * Parse only explicit line-start scene labels. Supports plain text and common
 * Markdown heading/bold wrappers while leaving story dialogue and prose intact.
 */
export function parseSceneBlocks(story: string): string[] {
  const heading =
    /^[\t ]*(?:Scene(?:[\t ]+Number)?[\t ]*(?:[:：][\t ]*)?|Screen|Part|Episode|দৃশ্য|সিন|স্কিন|স্কীন|স্ক্রিন|স্ক্রীন|পার্ট|পর্ব)[\t ]*([0-9০-৯]+|[^\s:：—–|]+)(?:[\t ]*(?:[:：]|[—–|]|-[\t ]+)[\t ]*(.*?))?[\t ]*$/iu;
  const lines = story.match(/[^\r\n]*(?:\r\n|\n|\r|$)/g) ?? [];
  const starts: { offset: number; contentOffset: number }[] = [];
  let offset = 0;

  for (const rawLine of lines) {
    const line = rawLine.replace(/(?:\r\n|\n|\r)$/, "");
    const normalized = line
      .replace(/^[\t ]{0,3}#{1,6}[\t ]*/, "")
      .replace(/\*\*|__/g, "")
      .trim();
    const match = heading.exec(normalized);
    const token = match?.[1]?.toLowerCase();
    if (match && token && (/^[0-9০-৯]+$/.test(token) || writtenNumbers.has(token))) {
      const inlineBody = match[2];
      const bodyStart = inlineBody ? line.lastIndexOf(inlineBody) : rawLine.length;
      starts.push({
        offset,
        contentOffset: inlineBody ? offset + Math.max(0, bodyStart) : offset + rawLine.length,
      });
    }
    offset += rawLine.length;
  }

  if (!starts.length) return [story.trim()];
  const preamble = story.slice(0, starts[0]!.offset).trim();
  // A lone heading after ordinary prose is ambiguous; keep the original text intact.
  if (starts.length === 1 && preamble) return [story.trim()];
  const blocks = starts.map((start, i) => {
    const next = starts[i + 1];
    let body = story.slice(start.contentOffset, next?.offset ?? story.length);
    // Remove only the line break that separates this block from the next heading.
    body = body.replace(/(?:\r\n|\n|\r)$/, "");
    return body;
  });
  // Keep title, genre, duration and other project-wide notes with Scene 01
  // so the complete project context is not lost when splitting the script.
  if (preamble && blocks[0]?.trim()) {
    blocks[0] = "STORY-WIDE PROJECT CONTEXT (applies to every scene):\n" + preamble + "\n\n" + blocks[0];
  }
  return blocks;
}

export function validateSceneBlocks(blocks: string[], active: number): string | null {
  for (const [index, story] of blocks.entries()) {
    const sceneNumber = active + index + 1;
    if (!story.trim()) return `Scene ${sceneNumber}: গল্প খালি — Scene ভাগ করা যায়নি।`;
    if (story.length > 12000)
      return `Scene ${sceneNumber}: গল্প ১২,০০০ অক্ষরের বেশি — Scene ভাগ করা যায়নি।`;
  }
  return null;
}

type SceneWithCharacterIds = SyncScene & { characterIds?: string[]; command?: string };

export function insertSceneBlocks<T extends SceneWithCharacterIds>(
  scenes: T[],
  active: number,
  blocks: string[],
): T[] {
  const current = scenes[active];
  const preserveCurrent =
    current && (current.command || current.referenceAssets || current.image || current.video || current.memory);
  const inserted = blocks.map((story) => ({
    ...(current ?? {}),
    story,
    command: "",
    referenceAssets: "",
    image: "",
    video: "",
    memory: "",
    status: "pending",
    ...(current?.characterIds ? { characterIds: current.characterIds } : {}),
  }) as unknown as T);
  return [
    ...scenes.slice(0, active),
    ...inserted,
    ...(preserveCurrent ? [current] : []),
    ...scenes.slice(active + 1),
  ];
}

export async function saveScenesWithPrompts(
  state: CloudState,
  save: (index: number) => Promise<boolean>,
  progress: (current: number, total: number) => void,
) {
  const candidates = state.scenes.flatMap((scene, index) =>
    scene.image.trim() || scene.video.trim() ? [index] : [],
  );
  const failedScenes: number[] = [];
  let succeeded = 0;
  for (const [offset, index] of candidates.entries()) {
    progress(offset + 1, candidates.length);
    const scene = state.scenes[index];
    if (!scene || scene.video.length > VIDEO_LIMIT) {
      failedScenes.push(index + 1);
      continue;
    }
    try {
      if (await save(index)) succeeded++;
      else failedScenes.push(index + 1);
    } catch {
      failedScenes.push(index + 1);
    }
  }
  return { succeeded, failedScenes, skipped: state.scenes.length - candidates.length };
}

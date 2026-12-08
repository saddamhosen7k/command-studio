const QUOTE_RE = /"([^"\n]+)"|“([^”\n]+)”/g;

/** Quoted Bengali lines from the story that are not present verbatim in the video prompt. */
export function missingDialogues(story: string, video: string): string[] {
  const lines = [...story.matchAll(QUOTE_RE)]
    .map((m) => (m[1] ?? m[2] ?? "").trim())
    .filter((line) => /[\u0980-\u09FF]/.test(line));

  return [...new Set(lines)].filter((line) => !video.includes(line));
}

export function countDialogues(story: string): number {
  return new Set(
    [...story.matchAll(QUOTE_RE)]
      .map((m) => (m[1] ?? m[2] ?? "").trim())
      .filter((line) => /[\u0980-\u09FF]/.test(line)),
  ).size;
}

export const SHEETS_PROJECT_ID = "story-prompt-maker-part-by-part";
// Google Sheets storage for Story Command Studio.
export const SPREADSHEET_ID = "REPLACE_WITH_YOUR_SPREADSHEET_ID";
export const SCENES_TAB = "Scenes";
export const SCENE_HEADERS = [
  "Scene Number",
  "Reference Assets Used",
  "Image Prompt",
  "Video Prompt",
  "Master Lock",
  "Previous Scene Memory",
  "Scene Ending Memory",
];

export type SyncScene = {
  story: string;
  referenceAssets: string;
  image: string;
  video: string;
  memory: string;
};

export type CloudState = {
  masterLock: string;
  duration: number;
  ratio: string;
  scenes: SyncScene[];
};

export type CloudSnapshot = {
  state: CloudState;
  updatedAt: string;
  savedSceneNumbers: number[];
};

function cell(row: unknown[] | undefined, index: number): string {
  const value = row?.[index];
  return value == null ? "" : String(value);
}

export type SyncUpdate = { rowNumber: number; values: string[] };

/** One explicit manual save: exactly one scene's row, plus the values it depends on. */
export type SceneSavePayload = {
  sceneNumber: number;
  story: string;
  referenceAssets: string;
  masterLock: string;
  previousMemory: string;
  memory: string;
  image: string;
  video: string;
  duration: number;
  ratio: string;
};

export function scenePayload(state: CloudState, index: number): SceneSavePayload {
  const scene = state.scenes[index] ?? { story: "", referenceAssets: "", image: "", video: "", memory: "" };
  return {
    sceneNumber: index + 1,
    story: scene.story,
    referenceAssets: scene.referenceAssets,
    masterLock: state.masterLock,
    previousMemory: index > 0 ? (state.scenes[index - 1]?.memory ?? "") : "",
    memory: scene.memory,
    image: scene.image,
    video: scene.video,
    duration: state.duration,
    ratio: state.ratio,
  };
}

/** Stable fingerprint used to tell whether the active scene changed since its last confirmed save. */
export function sceneSignature(payload: SceneSavePayload): string {
  return JSON.stringify({
    sceneNumber: payload.sceneNumber,
    referenceAssets: payload.referenceAssets,
    image: payload.image,
    video: payload.video,
    masterLock: payload.masterLock,
    previousMemory: payload.previousMemory,
    memory: payload.memory,
  });
}

/**
 * Upserts one scene by Scene Number and writes only the seven visible sheet columns.
 */
export function buildSceneUpsert(
  payload: SceneSavePayload,
  sheetValues: unknown[][],
  _now: string,
): SyncUpdate {
  let match: { rowNumber: number; row: unknown[] } | undefined;
  sheetValues.slice(1).forEach((row, index) => {
    if (match) return;
    if (Number(cell(row, 0)) === payload.sceneNumber)
      match = { rowNumber: index + 2, row };
  });
  const rowNumber = match?.rowNumber ?? Math.max(2, sheetValues.length + 1);
  return {
    rowNumber,
    values: [
      String(payload.sceneNumber),
      payload.referenceAssets,
      payload.image,
      payload.video,
      payload.masterLock,
      payload.previousMemory,
      payload.memory,
    ],
  };
}

/** Restores only this app's rows, ordered by scene number. Other projects in the tab are ignored. */
export function parseCloudSnapshot(sheetValues: unknown[][]): CloudSnapshot | null {
  const byScene = new Map<number, unknown[]>();
  for (const row of sheetValues.slice(1)) {
    const sceneNumber = Number(cell(row, 0));
    if (!Number.isInteger(sceneNumber) || sceneNumber < 1) continue;
    byScene.set(sceneNumber, row);
  }
  if (!byScene.size) return null;

  const savedSceneNumbers = [...byScene.keys()].sort((a, b) => a - b);
  const latestSceneNumber = savedSceneNumbers[savedSceneNumbers.length - 1] ?? 0;
  const latest = byScene.get(latestSceneNumber) ?? [];
  const maxSceneNumber = latestSceneNumber;
  const scenes: SyncScene[] = Array.from({ length: maxSceneNumber }, () => ({
    story: "",
    referenceAssets: "",
    memory: "",
    image: "",
    video: "",
  }));

  for (const [sceneNumber, row] of byScene) {
    scenes[sceneNumber - 1] = {
      story: "",
      referenceAssets: cell(row, 1),
      memory: cell(row, 6),
      image: cell(row, 2),
      video: cell(row, 3),
    };
    if (sceneNumber > 1 && !byScene.has(sceneNumber - 1)) {
      scenes[sceneNumber - 2] = {
        story: "",
        referenceAssets: "",
        memory: cell(row, 5),
        image: "",
        video: "",
      };
    }
  }

  return {
    updatedAt: "",
    savedSceneNumbers,
    state: {
      masterLock: cell(latest, 4),
      duration: 10,
      ratio: "16:9",
      scenes,
    },
  };
}

export function hasMeaningfulLocal(state: CloudState): boolean {
  return Boolean(
    state.masterLock.trim() ||
    state.scenes.some(
      (scene) =>
        scene.story.trim() || scene.referenceAssets.trim() || scene.image.trim() || scene.video.trim() || scene.memory.trim(),
    ),
  );
}

export function cloudStatesEqual(a: CloudState, b: CloudState): boolean {
  return (
    a.masterLock === b.masterLock &&
    a.scenes.length === b.scenes.length &&
    a.scenes.every((scene, index) => {
      const other = b.scenes[index];
      return Boolean(
        other &&
        scene.referenceAssets === other.referenceAssets &&
        scene.image === other.image &&
        scene.video === other.video &&
        scene.memory === other.memory,
      );
    })
  );
}

export function canUseSheetsCloud(configured: boolean, owner: boolean | undefined): boolean {
  return configured && owner === true;
}

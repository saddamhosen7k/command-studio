import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Copy, Eraser, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { VIDEO_LIMIT } from "@/lib/video-prompt-utils";
import { insertSceneBlocks, parseSceneBlocks, validateSceneBlocks } from "@/lib/scene-batch";
import { countDialogues, missingDialogues } from "@/lib/dialogue-check";
import { makeBackup, parseBackup } from "@/lib/backup";
import { CharacterReferenceLibrary } from "@/components/character-reference-library";
import { ChatGPTPromptButton } from "@/components/chatgpt-prompt-button";
import { FormCommandCopyButton } from "@/components/form-command-copy-button";
import { buildChatGPTCommand } from "@/lib/chatgpt-prompt-command";
import { parseChatGPTResult } from "@/lib/parse-chatgpt-result";
import { exportCharacterLibrary, restoreCharacterLibrary, listCharacters } from "@/lib/character-library";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Command Studio" },
      {
        name: "description",
        content: "গল্প ও Character Lock সাজিয়ে ChatGPT Command তৈরি করুন; ChatGPT থেকে Prompt নিয়ে এখানে সংরক্ষণ করুন।",
      },
      { property: "og:title", content: "Command Studio" },
      {
        property: "og:description",
        content: "গল্প ও Character Lock সাজিয়ে ChatGPT Command তৈরি করুন; ChatGPT থেকে Prompt নিয়ে এখানে সংরক্ষণ করুন।",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const DURATIONS = [6, 8, 10, 12, 15, 20, 22];
const RATIOS = ["16:9", "9:16", "1:1"];
const LOCAL_PROJECT_ID = "story-prompt-maker-part-by-part";
const KEY = "spm-v1"; // Keep the legacy key so existing browser drafts continue to load.


type Scene = {
  story: string;
  command: string;
  referenceAssets: string;
  image: string;
  video: string;
  memory: string;
  characterIds?: string[];
  status?: "pending" | "filled" | "saved";
};
type State = {
  projectId: string;
  masterLock: string;
  voiceLock: string;
  duration: number;
  ratio: string;
  scenes: Scene[];
  active: number;
  characterIds: string[];
};

const blank = (): Scene => ({ story: "", command: "", referenceAssets: "", image: "", video: "", memory: "", status: "pending" });
const initial: State = {
  projectId: "",
  masterLock: "",
  voiceLock: "",
  duration: 10,
  ratio: "16:9",
  scenes: [blank()],
  active: 0,
  characterIds: [],
};

function Index() {
  const [s, setS] = useState<State>(initial);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [chatGPTResult, setChatGPTResult] = useState("");
  const [sceneMemoryOpen, setSceneMemoryOpen] = useState(false);
  const [masterLockOpen, setMasterLockOpen] = useState(false);
  const [voiceLockOpen, setVoiceLockOpen] = useState(false);
  const [imagePromptOpen, setImagePromptOpen] = useState(false);
  const [videoPromptOpen, setVideoPromptOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [chatGPTResultOpen, setChatGPTResultOpen] = useState(false);
  const [referenceAssetsOpen, setReferenceAssetsOpen] = useState(false);
  const restoreInput = useRef<HTMLInputElement>(null);
  const manualCopyRef = useRef<HTMLTextAreaElement>(null);
  const [manualCopy, setManualCopy] = useState<{ label: string; text: string } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw) as State;
        if (Array.isArray(p.scenes) && p.scenes.length) {
          setS({
            ...initial,
            ...p,
            projectId: typeof p.projectId === "string" && p.projectId.trim() ? p.projectId : LOCAL_PROJECT_ID,
            characterIds: Array.isArray(p.characterIds) ? p.characterIds.filter((id): id is string => typeof id === "string") : [...new Set(p.scenes.flatMap((scene) => Array.isArray(scene.characterIds) ? scene.characterIds.filter((id): id is string => typeof id === "string") : []))],
            scenes: p.scenes.map((scene) => ({
              ...blank(),
              ...scene,
              story: typeof scene.story === "string" ? scene.story : "",
              command: typeof scene.command === "string" ? scene.command : "",
              referenceAssets: typeof scene.referenceAssets === "string" ? scene.referenceAssets : "",
              image: typeof scene.image === "string" ? scene.image : "",
              video: typeof scene.video === "string" ? scene.video : "",
              memory: typeof scene.memory === "string" ? scene.memory : "",
              characterIds: Array.isArray(scene.characterIds) ? scene.characterIds.filter((id): id is string => typeof id === "string") : [],
              status: scene.status === "filled" || scene.status === "saved" ? scene.status : "pending",
            })),
            active: Math.min(p.active ?? 0, p.scenes.length - 1),
          });
        } else {
          setS({
            ...initial,
            projectId: typeof p.projectId === "string" && p.projectId.trim() ? p.projectId : LOCAL_PROJECT_ID,
          });
        }
      } else {
        setS({ ...initial, projectId: LOCAL_PROJECT_ID });
      }
    } catch {
      setS({ ...initial, projectId: LOCAL_PROJECT_ID });
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(s));
  }, [s, loaded]);

  useEffect(() => {
    if (manualCopy) {
      manualCopyRef.current?.focus();
      manualCopyRef.current?.select();
    }
  }, [manualCopy]);

  const rawScene = s.scenes[s.active] ?? blank();
  const scene: Scene = {
    ...blank(),
    ...rawScene,
    story: typeof rawScene.story === "string" ? rawScene.story : "",
    command: typeof rawScene.command === "string" ? rawScene.command : "",
    referenceAssets: typeof rawScene.referenceAssets === "string" ? rawScene.referenceAssets : "",
    image: typeof rawScene.image === "string" ? rawScene.image : "",
    video: typeof rawScene.video === "string" ? rawScene.video : "",
    memory: typeof rawScene.memory === "string" ? rawScene.memory : "",
    characterIds: Array.isArray(rawScene.characterIds) ? rawScene.characterIds : [],
    status: rawScene.status === "filled" || rawScene.status === "saved" ? rawScene.status : "pending",
  };
  const prevMemory = s.active > 0 ? (s.scenes[s.active - 1]?.memory ?? "") : "";
  const videoLen = scene.video.length;
  const over = videoLen > VIDEO_LIMIT;
  const missing = scene.video ? missingDialogues(scene.story, scene.video) : [];

  async function pasteStoryFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) { toast.info("Clipboard is empty."); return; }
      patchScene({ story: text });
      toast.success("Story pasted.");
    } catch {
      toast.error("Clipboard access was blocked. Tap the story box and use Paste.");
    }
  }

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) { toast.info("Clipboard is empty."); return; }
      setChatGPTResult(text);
      toast.success("ChatGPT Result pasted from clipboard. Open the section manually when ready.");
    } catch {
      toast.error("Clipboard access was blocked. Click the result box and press Ctrl+V.");
    }
  }

  function pasteChatGPTResult() {
    const targetIndex = s.active;
    const parsed = parseChatGPTResult(chatGPTResult);
    if (!parsed.found.length) {
      toast.error("কোনো পরিচিত Result section পাওয়া যায়নি। ChatGPT-এর সম্পূর্ণ উত্তর কপি করুন।");
      return;
    }

    const values: Partial<Scene> = {
      ...(parsed.referenceAssets !== undefined ? { referenceAssets: parsed.referenceAssets } : {}),
      ...(parsed.image !== undefined ? { image: parsed.image } : {}),
    };
    const resultWarnings: string[] = [];
    if (parsed.video !== undefined) {
      if (parsed.video.length > VIDEO_LIMIT) {
        resultWarnings.push(`Video prompt exceeds ${VIDEO_LIMIT.toLocaleString("en-US")} characters (${parsed.video.length.toLocaleString("en-US")}) — it was not inserted.`);
      } else {
        values.video = parsed.video;
      }
    }
    if (parsed.memory !== undefined) {
      values.memory = parsed.memory;
    }
    // APPLY always replaces every section present in the new ChatGPT result,
    // even when the corresponding Scene field already contains older text.
    const replaceKeys = (["referenceAssets", "image", "video", "memory"] as const)
      .filter((key) => values[key] !== undefined);
    const replacedCount = replaceKeys.length;
    const sectionLabels: Record<(typeof replaceKeys)[number], string> = {
      referenceAssets: "REFERENCE ASSETS",
      image: "IMAGE PROMPT",
      video: "VIDEO PROMPT",
      memory: "SCENE MEMORY",
    };
    const overwritten = replaceKeys.filter((key) => Boolean(s.scenes[targetIndex]?.[key]?.trim()));
    if (overwritten.length) {
      const names = overwritten.map((key) => sectionLabels[key]).join(", ");
      const confirmed = window.confirm(
        `Scene ${String(targetIndex + 1).padStart(2, "0")}-এ ${names} section-এ আগের লেখা আছে। APPLY করলে এই section-গুলোর পুরোনো লেখা নতুন ChatGPT Result দিয়ে Replace হবে। Result-এ নেই এমন section অপরিবর্তিত থাকবে। চালিয়ে যাবেন?`,
      );
      if (!confirmed) return;
    }
    const replacePatch = Object.fromEntries(
      replaceKeys.map((key) => [key, values[key]]),
    ) as Partial<Scene>;
    setS((state) => ({
      ...state,
      scenes: state.scenes.map((item, index) =>
        index === targetIndex ? { ...item, ...replacePatch, ...(replacedCount ? { status: "filled" as const } : {}) } : item,
      ),
    }));

    setChatGPTResult("");
    if (replacedCount) {
      toast.success(`Scene ${String(targetIndex + 1).padStart(2, "0")}-এর ${replacedCount}টি section নতুন ChatGPT Result দিয়ে Replace হয়েছে।`);
    } else {
      toast.info("নতুন Result-এ প্রয়োগ করার মতো কোনো section পাওয়া যায়নি।");
    }
    setError(resultWarnings.join(" "));
  }

  function splitCurrentStoryIntoScenes() {
    const blocks = parseSceneBlocks(scene.story);
    if (blocks.length <= 1) {
      toast.info("একাধিক Scene heading পাওয়া যায়নি। প্রতিটি Scene-এর শুরুতে আলাদা লাইনে Scene 01:, Scene 02: এভাবে লিখুন।");
      return;
    }
    const validationError = validateSceneBlocks(blocks, s.active);
    if (validationError) {
      setError(validationError);
      return;
    }
    const message = `${blocks.length}টি Scene/Screen পাওয়া গেছে। বর্তমান গল্পটি আলাদা Scene Tab-এ ভাগ করা হবে। বর্তমান Scene-এর আগে থেকে থাকা Command বা Output থাকলে সেগুলো নতুন Scene-গুলোর পরে আলাদা করে রাখা হবে। চালিয়ে যাবেন?`;
    if (!confirm(message)) return;
    setS((state) => ({
      ...state,
      scenes: insertSceneBlocks(state.scenes, state.active, blocks),
    }));
    setChatGPTResult("");
    setError("");
    toast.success(`${blocks.length}টি আলাদা Scene Tab তৈরি হয়েছে।`);
  }
  const patchScene = (p: Partial<Scene>) =>
    setS((st) => ({
      ...st,
      scenes: st.scenes.map((sc, i) => (i === st.active ? { ...sc, ...p, status: "pending" } : sc)),
    }));

  async function createCurrentChatGPTCommand(): Promise<string> {
    const targetIndex = s.active;
    const allCharacters = await listCharacters();
    const currentStory = s.scenes[targetIndex]?.story ?? "";
    if (!currentStory.trim()) {
      throw new Error("এই Screen-এর গল্পের ঘর খালি। আগে এই Scene-এর গল্প লিখুন।");
    }

    const command = buildChatGPTCommand({
      scenes: s.scenes,
      activeIndex: targetIndex,
      masterLock: s.masterLock,
      voiceLock: s.voiceLock,
      duration: s.duration,
      ratio: s.ratio,
      characters: allCharacters,
      selectedCharacterIds: s.characterIds ?? [],
    });

    setS((state) => ({
      ...state,
      scenes: state.scenes.map((item, index) =>
        index === targetIndex ? { ...item, command, status: "pending" } : item,
      ),
    }));
    toast.success(`শুধু Scene ${String(targetIndex + 1).padStart(2, "0")}-এর Command তৈরি ও সংরক্ষণ হয়েছে।`);
    return command;
  }

  async function downloadBackup() {
    try {
      const characterLibrary = await exportCharacterLibrary();
      const json = makeBackup({
        masterLock: s.masterLock,
        voiceLock: s.voiceLock,
        duration: s.duration,
        ratio: s.ratio,
        scenes: s.scenes,
        characterIds: s.characterIds,
        projectId: s.projectId,
        characterLibrary,
      });
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `story-command-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Backup তৈরি করা যায়নি।");
    }
  }

  async function restoreBackup(file: File) {
    const result = parseBackup(await file.text());
    if (!result.ok) return setError(result.error);
    if (!confirm("বর্তমান সব দৃশ্য Backup দিয়ে বদলে যাবে। Backup-এ Character Library থাকলে বর্তমান লিখিত Character Profile-ও বদলে যাবে। পুরোনো IndexedDB image data মুছে ফেলা হবে না। নিশ্চিত?")) return;
    const d = result.data;
    if (d.characterLibrary) {
      try {
        await restoreCharacterLibrary(d.characterLibrary);
        window.dispatchEvent(new Event("spm-character-library-updated"));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Character Library Restore করা যায়নি।");
        return;
      }
    }
    const sceneData = { ...d };
    delete sceneData.characterLibrary;
    setS((st) => ({
      ...st,
      ...sceneData,
      characterIds: Array.isArray(d.characterIds) ? d.characterIds : [...new Set(d.scenes.flatMap((item) => item.characterIds ?? []))],
      duration: DURATIONS.includes(d.duration) ? d.duration : st.duration,
      active: 0,
    }));
    setError(
      result.droppedVideos.length
        ? `Video prompts in Scene ${result.droppedVideos.join(", ")} exceeded 5,000 characters and were skipped.`
        : "",
    );
    toast.success("Backup থেকে ফিরিয়ে আনা হয়েছে");
  }

  function onNextScene() {
    setError(scene.memory.trim() ? "" : "সতর্কতা: আগের Scene-এর Ending Memory খালি। পরের Scene-এর Command-এ ধারাবাহিকতার তথ্য অনুপস্থিত দেখানো হবে।");
    setChatGPTResult("");
    setS((st) => ({ ...st, scenes: [...st.scenes, blank()], active: st.scenes.length }));
  }

  function removeActiveScene() {
    const sceneNumber = s.active + 1;
    const message = s.scenes.length === 1
      ? `Scene ${String(sceneNumber).padStart(2, "0")} মুছে দিলে একটি নতুন খালি Scene থাকবে। নিশ্চিত?`
      : `Scene ${String(sceneNumber).padStart(2, "0")} এবং এর সব লেখা ও Prompt মুছে যাবে। নিশ্চিত?`;
    if (!confirm(message)) return;
    setChatGPTResult("");
    setS((st) => {
      if (st.scenes.length <= 1) {
        return { ...st, scenes: [blank()], active: 0 };
      }
      const scenes = st.scenes.filter((_, index) => index !== st.active);
      return { ...st, scenes, active: Math.min(st.active, scenes.length - 1) };
    });
    setError("");
    toast.success(`Scene ${String(sceneNumber).padStart(2, "0")} রিমুভ করা হয়েছে।`);
  }

  async function copy(text: string, label: string, block = false) {
    if (!text) return;
    if (block) {
      toast.error(`Video prompt exceeds ${VIDEO_LIMIT} characters — copying is disabled.`);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setManualCopy(null);
      toast.success(`${label} কপি হয়েছে`);
    } catch {
      setManualCopy({ label, text });
      toast.error("Automatic Copy কাজ করেনি। নিচের Manual Copy box থেকে Ctrl+C চাপুন।");
    }
  }

  function clearAll() {
    if (!confirm("সব দৃশ্য, মাস্টার লক ও আউটপুট মুছে যাবে। নিশ্চিত?")) return;
    setS({ ...initial, projectId: s.projectId || LOCAL_PROJECT_ID });
    setChatGPTResult("");
    setManualCopy(null);
    setError("");
  }

  return (
    <main className="min-h-screen bg-background px-3 py-4 text-foreground sm:px-4 sm:py-5">
      {manualCopy && (
        <section className="mx-auto mb-3 max-w-screen-2xl rounded-lg border border-amber-500/50 bg-amber-500/10 p-3" role="alert">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">Manual Copy — {manualCopy.label}</p>
              <p className="text-xs text-muted-foreground">লেখাটি Select করা আছে। এখন Ctrl+C চাপুন।</p>
            </div>
            <button type="button" className="btn btn-ghost px-3 py-1.5 text-xs" onClick={() => setManualCopy(null)}>Close</button>
          </div>
          <textarea
            ref={manualCopyRef}
            aria-label="Manual Copy Text"
            readOnly
            className="field mt-2 min-h-24 select-text font-mono text-xs"
            value={manualCopy.text}
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => event.currentTarget.select()}
          />
          <p className="mt-1 text-xs text-muted-foreground">আবার Select করতে box-এর ভেতরে click করুন, তারপর Ctrl+C চাপুন।</p>
        </section>
      )}
      <div className="mx-auto grid max-w-screen-2xl grid-cols-1 gap-2 xl:grid-cols-2">
        <div className="contents">
        <section className="card-blue min-w-0 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-2">
            <h1 className="text-xl font-bold sm:text-2xl">Command Studio</h1>
            <FormCommandCopyButton />
          </div>
          <details className="mt-2 rounded-lg border border-primary/25 bg-primary/5 p-3">
            <summary className="cursor-pointer text-sm font-semibold">HOW TO FILL THIS FORM — ChatGPT instructions are added automatically</summary>
            <div className="mt-2 space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p><strong>1. SCENE STORY:</strong> Paste only your story and exact dialogue into each Scene tab. Split a long story into Scene 01, Scene 02, etc. Keep each scene's events and dialogue clear.</p>
              <p><strong>2. CHARACTER LIBRARY:</strong> Add/select your permanent characters once for this story. Use their real Character Reference Images separately in your image/video tool. Do not add one-scene extras as permanent characters.</p>
              <p><strong>3. MASTER VISUAL LOCK:</strong> Fill the global art style, world, recurring location/look and visual rules once. If you have no special global lock, leave it blank.</p>
              <p><strong>4. GLOBAL VOICE LOCK:</strong> Fill language, accent/pronunciation and shared voice rules if needed. Character-specific voices belong in each Character Library profile. Otherwise leave blank.</p>
              <p><strong>5. DURATION + RATIO:</strong> Select the output length and screen shape for this scene.</p>
              <p><strong>6. OPTIONAL DETAILS:</strong> Put scene-specific location/prop REF-IDs, exact cast list, temporary character details, entry/exit, costume changes and previous-frame requirements inside that Scene Story. If a character appears only once, write “TEMPORARY — THIS SCENE ONLY — NO PERMANENT REF-ID”.</p>
              <p><strong>7. NEXT SCENE:</strong> After ChatGPT returns the four tagged blocks, paste the full result here. The SCENE_MEMORY becomes the next scene's continuity source. If needed, manually attach the previous scene's final frame separately in your image/video tool.</p>
              <p className="font-semibold text-foreground">You do NOT need to ask ChatGPT to add outfit locks, eye-line, object permanence, character count, reference planning or continuity rules. Command Studio inserts these automatically when you create the command. Unknown details stay unspecified; ChatGPT must not invent them.</p>
            </div>
          </details>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-3 text-left"
            onClick={() => setMasterLockOpen((open) => !open)}
            aria-expanded={masterLockOpen}
            aria-controls="master-visual-lock-content"
          >
            <h2 className="sec-title">MASTER VISUAL LOCK</h2>
            <ChevronDown className={masterLockOpen ? "h-5 w-5 shrink-0 rotate-180 transition-transform duration-200" : "h-5 w-5 shrink-0 transition-transform duration-200"} aria-hidden="true" />
          </button>
          <div className={masterLockOpen ? "mt-3 grid grid-cols-1 items-start gap-3 lg:grid-cols-2" : "mt-3 grid grid-cols-1 items-start gap-3"}>
            {masterLockOpen && (
              <div id="master-visual-lock-content" className="min-w-0">
                <div className="label">MASTER VISUAL LOCK DETAILS</div>
                <textarea
                  className="field min-h-24"
                  value={s.masterLock}
                  onChange={(e) => setS((st) => ({ ...st, masterLock: e.target.value }))}
                  placeholder="Paste Master Visual Lock..."
                />
              </div>
            )}
            <div className="min-w-0 rounded-lg border border-border bg-background/20 p-2">
              <div className="label">REFERENCE ASSETS</div>
              <div
                aria-label="Reference Assets — view only"
                aria-readonly="true"
                className="mt-1 min-h-10 max-h-28 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-border/70 bg-background/40 px-3 py-2 text-xs text-muted-foreground select-none"
              >
                {scene.referenceAssets || "No reference assets listed yet."}
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
            <div className="card-blue min-w-0">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 text-left"
                onClick={() => setVoiceLockOpen((open) => !open)}
                aria-expanded={voiceLockOpen}
                aria-controls="global-voice-lock-content"
              >
                <h3 className="sec-title">GLOBAL VOICE LOCK</h3>
                <ChevronDown className={voiceLockOpen ? "h-5 w-5 shrink-0 rotate-180 transition-transform duration-200" : "h-5 w-5 shrink-0 transition-transform duration-200"} aria-hidden="true" />
              </button>
              {voiceLockOpen && (
                <div id="global-voice-lock-content" className="mt-2">
                  <textarea
                    aria-label="গ্লোবাল ভয়েস লক"
                    className="field min-h-24"
                    value={s.voiceLock}
                    onChange={(e) => setS((st) => ({ ...st, voiceLock: e.target.value }))}
                    placeholder="Paste Global Voice Lock..."
                  />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <CharacterReferenceLibrary
                selectedIds={s.characterIds ?? []}
                onSelectedIdsChange={(ids) => setS((st) => ({ ...st, characterIds: ids }))}
              />
            </div>
          </div>
        </section>

        <section className="card-green min-w-0 ">
          <h2 className="sec-title">SCENE STORY</h2>
          <div className="scene-tabs grid grid-cols-4 gap-2 sm:flex sm:flex-wrap" role="tablist">
            {s.scenes.map((_, i) => (
              <button
                key={i}
                role="tab"
                aria-selected={i === s.active}
                onClick={() => { setChatGPTResult(""); setS((st) => ({ ...st, active: i })); }}
                className={i === s.active ? "tab tab-on" : "tab"}
              >
                Scene {String(i + 1).padStart(2, "0")}{s.scenes[i]?.status === "saved" ? " ✓" : s.scenes[i]?.status === "filled" ? " •" : ""}
              </button>
            ))}
            <button
              type="button"
              className="scene-remove tab border border-destructive/50 text-destructive hover:bg-destructive/10"
              onClick={removeActiveScene}
              aria-label="Remove active Scene"
            >
              Remove
            </button>
          </div>
          <div className="relative">
            <textarea
              aria-label="দৃশ্যের গল্প"
              className={scene.story.trim() ? "field min-h-28" : "field min-h-28 pr-20"}
              value={scene.story}
              onChange={(e) => patchScene({ story: e.target.value })}
              placeholder="Paste story and dialogue..."
            />
            {!scene.story.trim() && (
              <button
                type="button"
                className="btn btn-accent absolute right-2 top-2 z-10"
                onClick={pasteStoryFromClipboard}
              >
                Paste
              </button>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <div className="label">DURATION</div>
              <div className="duration-options flex flex-wrap gap-2">
                {DURATIONS.map((d) => (
                  <button
                    key={d}
                    onClick={() => setS((st) => ({ ...st, duration: d }))}
                    className={s.duration === d ? "chip chip-on" : "chip"}
                  >
                    {d}s
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="label">ASPECT RATIO</div>
              <div className="aspect-ratio-options flex flex-wrap gap-2">
                {RATIOS.map((r) => (
                  <button
                    key={r}
                    onClick={() => setS((st) => ({ ...st, ratio: r }))}
                    className={s.ratio === r ? "chip chip-on" : "chip"}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/50 bg-destructive/15 px-3 py-2 text-sm"
            >
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-accent"
              disabled={!scene.story.trim()}
              onClick={splitCurrentStoryIntoScenes}
              title="Scene 01:, Screen 01: বা স্কিন ১: heading দিয়ে লেখা গল্প আলাদা Tab-এ ভাগ করুন"
            >
              Split Scenes
            </button>
            <button
              className="btn btn-ghost"
              disabled={false}
              onClick={onNextScene}
              title="Next Scene"
              aria-label="Next Scene"
            >
              Next
            </button>
            <ChatGPTPromptButton
              disabled={!loaded}
              createCommand={createCurrentChatGPTCommand}
            />
          </div>
        </section>





        </div>
        <div className="contents">
        <section className="card-green min-w-0">
          <h2 className="sec-title">PROMPTS & OUTPUT</h2>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="min-w-0 rounded-lg border border-border bg-background/20 p-2">
            <div className="flex flex-col gap-1">
              <button type="button" className="flex w-full min-w-0 items-center justify-between gap-2 text-left" onClick={() => { setChatGPTResultOpen(false); setCommandOpen((open) => !open); }} aria-expanded={commandOpen} aria-controls="chatgpt-command-content">
                <span className="label">CHATGPT COMMAND</span>
                <ChevronDown className={commandOpen ? "h-5 w-5 shrink-0 rotate-180 transition-transform duration-200" : "h-5 w-5 shrink-0 transition-transform duration-200"} aria-hidden="true" />
              </button>
              <div className="flex justify-end">
                <button className="btn btn-ghost shrink-0 justify-center whitespace-nowrap px-2.5 py-1.5 text-xs inline-flex items-center gap-1.5" disabled={!scene.command} onClick={() => copy(scene.command, "ChatGPT Command")}><span>({scene.command.length.toLocaleString("en-US")})</span><span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary"><Copy className="h-4 w-4 stroke-[2.2]" aria-hidden="true" /></span>Copy</button>
              </div>
            </div>
            {commandOpen && <div id="chatgpt-command-content" className="mt-2">
              <textarea aria-label="ChatGPT Command Output" className="field min-h-28 font-mono text-xs leading-relaxed" value={scene.command} onChange={(e) => patchScene({ command: e.target.value })} placeholder="Generate command, then copy to ChatGPT." />
              <p className="hint mt-1 text-xs">Copy → ChatGPT-তে Paste করুন।</p>
            </div>}
          </div>
          <div className="min-w-0 rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2">
            <div className="flex flex-col gap-1">
              <button type="button" className="flex w-full min-w-0 items-center justify-between gap-2 text-left" onClick={() => { setCommandOpen(false); setChatGPTResultOpen((open) => !open); }} aria-expanded={chatGPTResultOpen} aria-controls="chatgpt-result-content">
                <span className="label">CHATGPT RESULT</span>
                <ChevronDown className={chatGPTResultOpen ? "h-5 w-5 shrink-0 rotate-180 transition-transform duration-200" : "h-5 w-5 shrink-0 transition-transform duration-200"} aria-hidden="true" />
              </button>
              <div className="flex items-center justify-end gap-2">
                <button className="btn btn-accent shrink-0" disabled={!chatGPTResult.trim()} onClick={pasteChatGPTResult}>APPLY</button>
                <button className="btn btn-ghost shrink-0 justify-center whitespace-nowrap px-2.5 py-1.5 text-xs inline-flex items-center gap-1.5" onClick={pasteFromClipboard}><span>({chatGPTResult.length.toLocaleString("en-US")})</span><span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary"><Copy className="h-4 w-4 stroke-[2.2]" aria-hidden="true" /></span>Paste</button>
              </div>
            </div>
            {chatGPTResultOpen && <div id="chatgpt-result-content" className="space-y-2">
              <textarea id="chatgpt-full-result" aria-label="সম্পূর্ণ ChatGPT Result Paste" className="field min-h-28 font-mono text-xs leading-relaxed" value={chatGPTResult} onChange={(e) => setChatGPTResult(e.target.value)} placeholder="Paste complete ChatGPT result..." />
              <div className="flex justify-end">
                <button className="btn btn-ghost" disabled={!chatGPTResult} onClick={() => setChatGPTResult("")}>CLEAR</button>
              </div>
              <p className="hint">APPLY করলে Result-এ থাকা section-গুলো বর্তমান Scene-এ Replace হবে। কোনো section-এ আগের লেখা থাকলে আগে Confirmation চাইবে; Result-এ নেই এমন section অপরিবর্তিত থাকবে।</p>
            </div>}
          </div>
          <div className="min-w-0 rounded-lg border border-border bg-background/20 p-2">
            <div className="flex flex-col gap-1">
              <button type="button" className="flex w-full min-w-0 items-center justify-between gap-2 text-left" onClick={() => setImagePromptOpen((open) => !open)} aria-expanded={imagePromptOpen} aria-controls="image-prompt-content">
                <span className="label">IMAGE PROMPT</span>
                <ChevronDown className={imagePromptOpen ? "h-5 w-5 shrink-0 rotate-180 transition-transform duration-200" : "h-5 w-5 shrink-0 transition-transform duration-200"} aria-hidden="true" />
              </button>
              <div className="flex justify-end">
                <button className="btn btn-ghost shrink-0 justify-center whitespace-nowrap px-2.5 py-1.5 text-xs inline-flex items-center gap-1.5" disabled={!scene.image} onClick={() => copy(scene.image, "Image Prompt")}><span>({scene.image.length.toLocaleString("en-US")})</span><span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary"><Copy className="h-4 w-4 stroke-[2.2]" aria-hidden="true" /></span>Copy</button>
              </div>
            </div>
            {imagePromptOpen && <div id="image-prompt-content" className="mt-2"><textarea aria-label="IMAGE PROMPT" className="field min-h-24" value={scene.image} onChange={(e) => patchScene({ image: e.target.value })} /></div>}
          </div>
          <div className="min-w-0 rounded-lg border border-border bg-background/20 p-2">
            <div className="flex flex-col gap-1">
              <button type="button" className="flex w-full min-w-0 items-center justify-between gap-2 text-left" onClick={() => setVideoPromptOpen((open) => !open)} aria-expanded={videoPromptOpen} aria-controls="video-prompt-content">
                <span className={over ? "label font-bold text-destructive" : "label"}>VIDEO + AUDIO PROMPT</span>
                <ChevronDown className={videoPromptOpen ? "h-5 w-5 shrink-0 rotate-180 transition-transform duration-200" : "h-5 w-5 shrink-0 transition-transform duration-200"} aria-hidden="true" />
              </button>
              <div className="flex justify-end">
                <button className="btn btn-ghost shrink-0 justify-center whitespace-nowrap px-2.5 py-1.5 text-xs inline-flex items-center gap-1.5" disabled={!scene.video || over} onClick={() => copy(scene.video, "Video Prompt", over)}><span>({videoLen.toLocaleString("en-US")})</span><span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary"><Copy className="h-4 w-4 stroke-[2.2]" aria-hidden="true" /></span>Copy</button>
              </div>
            </div>
            {videoPromptOpen && <div id="video-prompt-content" className="mt-2">
              <textarea aria-label="ভিডিও প্রম্পট" className="field min-h-32" value={scene.video} onChange={(e) => patchScene({ video: e.target.value })} />
              {over && <p className="mt-1 text-sm text-destructive">The 5,000-character limit has been exceeded. Shorten the prompt to enable copying.</p>}
              {scene.video && countDialogues(scene.story) > 0 && <p data-testid="dialogue-check" className={`mt-1 text-sm ${missing.length ? "text-destructive" : "text-muted-foreground"}`}>{missing.length ? `সংলাপ যাচাই: ${missing.length}টি লাইন ভিডিও প্রম্পটে হুবহু নেই — ${missing.map((l) => `"${l}"`).join(", ")}` : "সংলাপ যাচাই: সব বাংলা সংলাপ হুবহু আছে ✓"}</p>}
            </div>}
          </div>
          </div>
          <section className="card-blue lg:col-span-2">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-3 text-left"
            onClick={() => setSceneMemoryOpen((open) => !open)}
            aria-expanded={sceneMemoryOpen}
            aria-controls="scene-memory-content"
          >
            <h2 className="sec-title">SCENE MEMORY</h2>
            <ChevronDown className={sceneMemoryOpen ? "h-5 w-5 shrink-0 rotate-180 transition-transform duration-200" : "h-5 w-5 shrink-0 transition-transform duration-200"} aria-hidden="true" />
          </button>
          {sceneMemoryOpen && (
            <div id="scene-memory-content" className="mt-3">
              <textarea readOnly aria-label="Previous Scene Memory" className="field min-h-24 opacity-90" value={prevMemory} placeholder="No previous scene memory." />
              {s.active > 0 && !prevMemory.trim() && (
                <p role="alert" className="mt-2 rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm">
                  Warning: Previous Scene Ending Memory is empty. Continuity details will be missing; ChatGPT will not be asked to invent events.
                </p>
              )}
              <div className="mt-3">
                <div className="label">ENDING MEMORY ({scene.memory.length.toLocaleString("en-US")})</div>
                <textarea aria-label="Current Scene Ending Memory" className="field min-h-24" value={scene.memory} onChange={(e) => patchScene({ memory: e.target.value })} placeholder="Paste [SCENE_MEMORY]..." />
              </div>
            </div>
          )}
          </section>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
              title="Clear image and video prompts"
              aria-label="Clear output"
              onClick={() => patchScene({ image: "", video: "" })}
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              className="btn btn-danger px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
              title="Clear all scenes and master locks"
              aria-label="Clear all"
              onClick={clearAll}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear All</span>
            </button>
          </div>
        </section>

        </div>

        <div className="min-w-0 xl:col-span-2">
        <section className="card-blue">
          <h2 className="sec-title">SAVE & BACKUP</h2>
          <div className="save-backup-panel flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/40 p-2">
            <div className="min-w-0">
              <p className="text-sm font-medium">Auto Save</p>
              <p role="status" className="text-[11px] text-muted-foreground">{loaded ? "✓ Saved locally" : "Loading..."}</p>
            </div>
            <div className="save-backup-actions flex flex-wrap gap-1.5">
              <button className="btn btn-ghost px-3 py-1.5 text-xs" disabled title="Google Sheets সংযোগ চালু হলে ব্যবহার করা যাবে" aria-label="Google Sheets Current Scene Save">
                ☁ Scene
              </button>
              <button className="btn btn-ghost px-3 py-1.5 text-xs" disabled title="Google Sheets সংযোগ চালু হলে সব Scene সেভ হবে" aria-label="Google Sheets Save All Scenes">
                ☁ All
              </button>
              <button className="btn btn-ghost px-3 py-1.5 text-xs" disabled title="Google Sheets সংযোগ চালু হলে Restore করা যাবে" aria-label="Google Sheets Restore">
                ☁ Load
              </button>
              <button className="btn btn-accent px-3 py-1.5 text-xs" title="JSON Backup ডাউনলোড" aria-label="JSON Backup ডাউনলোড" onClick={downloadBackup}>
                ⬇ Backup
              </button>
              <button
                className="btn btn-ghost px-3 py-1.5 text-xs"
                title="JSON Restore"
                aria-label="JSON Restore"
                onClick={() => restoreInput.current?.click()}
              >
                ⬆ Restore
              </button>
            </div>
          </div>
          <input
            ref={restoreInput}
            type="file"
            accept="application/json,.json"
            aria-label="JSON Backup ফাইল"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void restoreBackup(f);
            }}
          />
        </section>
        </div>
      </div>
    </main>
  );
}

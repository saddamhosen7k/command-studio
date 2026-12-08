import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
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
      { title: "Story Command Studio" },
      {
        name: "description",
        content: "গল্প ও Character Lock সাজিয়ে ChatGPT Command তৈরি করুন; ChatGPT থেকে Prompt নিয়ে এখানে সংরক্ষণ করুন।",
      },
      { property: "og:title", content: "Story Command Studio" },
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
  const restoreInput = useRef<HTMLInputElement>(null);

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
        resultWarnings.push(`ভিডিও প্রম্পট ${VIDEO_LIMIT.toLocaleString("bn-BD")} অক্ষরের বেশি (${parsed.video.length.toLocaleString("bn-BD")}) — এই ঘরে বসানো হয়নি।`);
      } else {
        values.video = parsed.video;
      }
    }
    if (parsed.memory !== undefined) {
      if (parsed.memory.length > 500) {
        resultWarnings.push("Scene Memory ৫০০ অক্ষরের বেশি — কেটে না দিয়ে এই ঘরে বসানো হয়নি।");
      } else {
        values.memory = parsed.memory;
      }
    }
    const currentScene = s.scenes[targetIndex] ?? blank();
    const fillableKeys = (["referenceAssets", "image", "video", "memory"] as const)
      .filter((key) => values[key] !== undefined && !String(currentScene[key] ?? "").trim());
    const filledCount = fillableKeys.length;
    const fillPatch = Object.fromEntries(
      fillableKeys.map((key) => [key, values[key]]),
    ) as Partial<Scene>;
    setS((state) => ({
      ...state,
      scenes: state.scenes.map((item, index) =>
        index === targetIndex ? { ...item, ...fillPatch, ...(filledCount ? { status: "filled" as const } : {}) } : item,
      ),
    }));

    setChatGPTResult("");
    if (filledCount) {
      toast.success(`শুধু Scene ${String(targetIndex + 1).padStart(2, "0")}-এর ${filledCount}টি খালি ঘর পূরণ হয়েছে। আগে থেকে থাকা লেখা অপরিবর্তিত।`);
    } else {
      toast.info("এই Scene-এর পূরণ করার মতো কোনো খালি Prompt ঘর নেই। আগের লেখা অপরিবর্তিত রাখা হয়েছে।");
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
        ? `Scene ${result.droppedVideos.join(", ")}-এর ভিডিও প্রম্পট ৫০০০ অক্ষরের বেশি ছিল — বাদ দেওয়া হয়েছে।`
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
    if (false) return;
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
      toast.error(`ভিডিও প্রম্পট ${VIDEO_LIMIT} অক্ষরের বেশি — কপি বন্ধ`);
      return;
    }
    await navigator.clipboard.writeText(text);
    toast.success(`${label} কপি হয়েছে`);
  }

  function clearAll() {
    if (false) return;
    if (!confirm("সব দৃশ্য, মাস্টার লক ও আউটপুট মুছে যাবে। নিশ্চিত?")) return;
    setS({ ...initial, projectId: s.projectId || LOCAL_PROJECT_ID });
    setError("");
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground">
      <div className="mx-auto grid max-w-screen-2xl grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <header className="flex flex-wrap items-center justify-between gap-3 xl:col-span-2">
          <div className="min-w-0">
            <h1 className="text-xl font-bold sm:text-2xl">Story Command Studio</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              ১) Command Copy করুন → ২) ChatGPT-তে Paste করুন → ৩) ChatGPT-এর লেখা Prompt এখানে Paste করে সংরক্ষণ করুন।
            </p>
          </div>
          <FormCommandCopyButton />
        </header>

        <div className="flex min-w-0 flex-col gap-4">
        <section className="card-blue">
          <h2 className="sec-title">১. মাস্টার ভিজ্যুয়াল লক</h2>
          <p className="hint">
            চরিত্র, পোশাক, স্টাইল, আলো — একবার লিখুন। ব্রাউজারে Draft হিসেবে থাকবে।
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            লোকাল Draft নিজে থেকে রাখা হয়; নিচের বাটনে চাপলে তবেই সংরক্ষণ হবে।
          </p>
          <textarea
            className="field min-h-32"
            value={s.masterLock}
            onChange={(e) => setS((st) => ({ ...st, masterLock: e.target.value }))}
            placeholder="যেমন: চরিত্রের চেহারা, পোশাক, স্টাইল, আলো ও পরিবেশের স্থায়ী নিয়ম..."
          />
          <div className="mt-4 grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-border bg-background/30 p-3">
              <h3 className="label">গ্লোবাল ভয়েস লক (Voice Lock)</h3>
              <p className="hint mb-2">
                সব Scene-এ একই কণ্ঠের পরিচয়, পিচ ও উচ্চারণ বজায় রাখুন।
              </p>
              <textarea
                aria-label="গ্লোবাল ভয়েস লক"
                className="field min-h-24"
                value={s.voiceLock}
                onChange={(e) => setS((st) => ({ ...st, voiceLock: e.target.value }))}
                placeholder={"যেমন:\nবারু: প্রাণবন্ত মাঝারি-গভীর পুরুষ কণ্ঠ, বাংলাদেশি বাংলা।\nমূলাই: মজার মাঝারি পিচের পুরুষ কণ্ঠ, বাংলাদেশি বাংলা।\nপিজ্জি: আত্মবিশ্বাসী পরিষ্কার নারী কণ্ঠ, বাংলাদেশি বাংলা।"}
              />
            </div>
            <div className="min-w-0">
              <CharacterReferenceLibrary
                selectedIds={s.characterIds ?? []}
                onSelectedIdsChange={(ids) => setS((st) => ({ ...st, characterIds: ids }))}
              />
            </div>
          </div>
        </section>


        <section className="card-green">
          <h2 className="sec-title">২. দৃশ্যের গল্প</h2>
          <div className="flex flex-wrap gap-2" role="tablist">
            {s.scenes.map((_, i) => (
              <button
                key={i}
                role="tab"
                aria-selected={i === s.active}
                disabled={false}
                onClick={() => { setChatGPTResult(""); setS((st) => ({ ...st, active: i })); }}
                className={i === s.active ? "tab tab-on" : "tab"}
              >
                Scene {String(i + 1).padStart(2, "0")}{s.scenes[i]?.status === "saved" ? " ✓" : s.scenes[i]?.status === "filled" ? " •" : ""}
              </button>
            ))}
            <button
              type="button"
              className="tab border border-destructive/50 text-destructive hover:bg-destructive/10"
              disabled={false}
              onClick={removeActiveScene}
              aria-label="Remove active Scene"
            >
              Remove
            </button>
          </div>
          <textarea
            aria-label="দৃশ্যের গল্প"
            className="field min-h-40"
            value={scene.story}
            
            onChange={(e) => patchScene({ story: e.target.value })}
            placeholder="এই দৃশ্যের গল্প ও সংলাপ লিখুন..."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="label">সময়কাল (সেকেন্ড)</div>
              <div className="flex flex-wrap gap-2">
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
              <div className="label">অনুপাত</div>
              <div className="flex flex-wrap gap-2">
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
              গল্পকে Scene-এ ভাগ করুন
            </button>
            <button
              className="btn btn-ghost"
              disabled={false}
              onClick={onNextScene}
            >
              পরের দৃশ্য
            </button>
            <ChatGPTPromptButton
              disabled={!loaded}
              createCommand={createCurrentChatGPTCommand}
            />
          </div>
        </section>


        <section className="card-blue">
          <h2 className="sec-title">৪. Project Save & Load</h2>
          <p className="hint">এই সংস্করণে আপনার Project এই Browser-এর Local Storage-এ স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়। অন্য ডিভাইসে নেওয়ার জন্য JSON Backup Download করে Restore করুন। Google Sheets Sync পরবর্তী নিরাপদ সংস্করণে যুক্ত হবে।</p>
          <p role="status" className="text-sm text-muted-foreground">{loaded ? "লোকাল Auto Save চালু আছে।" : "আগের Draft লোড হচ্ছে..."}</p>
          <div className="rounded-lg border border-border bg-background/40 p-3 text-sm">
            <p className="font-medium">বর্তমান Project: {s.projectId || LOCAL_PROJECT_ID}</p>
            <p className="mt-1 text-muted-foreground">Scene, Master Lock, Voice Lock, Character selection এবং Prompt এই Browser-এ সংরক্ষিত থাকবে। Browser data মুছে ফেললে JSON Backup থেকে Restore করতে হবে।</p>
          </div>
        </section>

        <section className="card-blue">
          <h2 className="sec-title">৫. আগের দৃশ্যের মেমোরি</h2>
          <p className="hint">
            এখানে আগের দৃশ্যের সংরক্ষিত শেষ অবস্থা দেখাবে। প্রথম দৃশ্যে আগের মেমোরি থাকবে না।
          </p>
          <textarea
            readOnly
            aria-label="আগের দৃশ্যের মেমোরি"
            className="field min-h-24 opacity-90"
            value={prevMemory}
            placeholder="প্রথম দৃশ্য — আগের মেমোরি নেই"
          />
          {s.active > 0 && !prevMemory.trim() && (
            <p role="alert" className="mt-2 rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm">
              সতর্কতা: আগের Scene-এর Ending Memory নেই। Command-এ ধারাবাহিকতার তথ্য অনুপস্থিত দেখানো হবে; ChatGPT-কে কোনো ঘটনা অনুমান করতে বলা হবে না।
            </p>
          )}
          <div className="mt-3">
            <div className="label">
              এই দৃশ্যের Ending Memory — পরের দৃশ্যের জন্য ({scene.memory.length}/500)
            </div>
            <textarea
              aria-label="এই দৃশ্যের শেষ অবস্থা"
              className="field min-h-24"
              maxLength={500}
              value={scene.memory}
              onChange={(e) => patchScene({ memory: e.target.value })}
              placeholder="ChatGPT-এর [SCENE_MEMORY] অংশ এখানে Paste করুন (সর্বোচ্চ ৫০০ অক্ষর)।"
            />
          </div>
        </section>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
        <section className="card-green">
          <h2 className="sec-title">৩. ChatGPT Command ও Prompt ফলাফল</h2>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="label">সম্পূর্ণ ChatGPT Command ({scene.command.length.toLocaleString("bn-BD")} অক্ষর)</span>
              <button className="btn btn-ghost btn-sm" disabled={!scene.command} onClick={() => copy(scene.command, "ChatGPT Command")}>Copy Command</button>
            </div>
            <textarea
              aria-label="ChatGPT Command Output"
              className="field min-h-48 font-mono text-xs leading-relaxed"
              value={scene.command}
              onChange={(e) => patchScene({ command: e.target.value })}
              placeholder="উপরে ChatGPT Command তৈরি করুন বাটনে চাপলে সম্পূর্ণ Command এখানে থাকবে। Copy করে ChatGPT-তে Paste করুন।"
            />
            <p className="hint mt-1">Command কপি করে ChatGPT-তে Paste ও Send করুন। এটি শুধু Command কপি করে; ChatGPT-তে স্বয়ংক্রিয় API call বা Image/Video generation করে না।</p>
          </div>
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2">
            <label className="label" htmlFor="chatgpt-full-result">বর্তমান Scene-এর ChatGPT Result Paste করুন</label>
            <textarea id="chatgpt-full-result" aria-label="সম্পূর্ণ ChatGPT Result Paste" className="field min-h-36 font-mono text-xs leading-relaxed" value={chatGPTResult} onChange={(e) => setChatGPTResult(e.target.value)} placeholder="ChatGPT-তে Command পাঠিয়ে যে চারটি tagged block পাবেন, সম্পূর্ণ উত্তর এখানে Paste করুন..." />
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-accent" disabled={!chatGPTResult.trim() || false} onClick={pasteChatGPTResult}>এই Scene-এর খালি Prompt Fill করুন</button>
              <button className="btn btn-ghost" disabled={!chatGPTResult} onClick={() => setChatGPTResult("")}>Paste Box পরিষ্কার</button>
            </div>
            <p className="hint">এই বক্সের Result শুধু বর্তমানে খোলা Scene-এ বসবে। Image Prompt, Video Prompt, Reference Assets ও Memory-এর যে ঘর খালি আছে শুধু সেগুলো পূরণ হবে; আগে থেকে লেখা কোনো তথ্য বদলাবে না এবং অন্য Scene-এ যাবে না।</p>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="label">Reference Assets Used</span>
              <button
                className="btn btn-ghost btn-sm"
                disabled={!scene.referenceAssets}
                onClick={() => copy(scene.referenceAssets, "Reference Assets Used")}
              >
                কপি
              </button>
            </div>
            <textarea
              aria-label="Reference Assets Used"
              className="field min-h-28"
              value={scene.referenceAssets}
              onChange={(e) => patchScene({ referenceAssets: e.target.value })}
              placeholder="ChatGPT-এর [REFERENCE_ASSETS] অংশ এখানে Paste করুন। কোন চরিত্রের Reference Image, Location Reference এবং আগের Scene-এর শেষ ছবি Attach করতে হবে তা দেখাবে।"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="label">
                ইমেজ প্রম্পট <span className="text-muted-foreground">({scene.image.length})</span>
              </span>
              <button
                className="btn btn-ghost btn-sm"
                disabled={!scene.image}
                onClick={() => copy(scene.image, "ইমেজ প্রম্পট")}
              >
                কপি
              </button>
            </div>
            <textarea
              aria-label="ইমেজ প্রম্পট"
              className="field min-h-40"
              value={scene.image}
              onChange={(e) => patchScene({ image: e.target.value })}
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="label">
                ভিডিও + অডিও প্রম্পট{" "}
                <span className={over ? "font-bold text-destructive" : "text-muted-foreground"}>
                  ({videoLen}/{VIDEO_LIMIT})
                </span>
              </span>
              <button
                className="btn btn-ghost btn-sm"
                disabled={!scene.video || over}
                onClick={() => copy(scene.video, "ভিডিও প্রম্পট", over)}
              >
                কপি
              </button>
            </div>
            <textarea
              aria-label="ভিডিও প্রম্পট"
              className="field min-h-56"
              value={scene.video}
              onChange={(e) => patchScene({ video: e.target.value })}
            />
            {over && (
              <p className="mt-1 text-sm text-destructive">
                ৫০০০ অক্ষরের সীমা পেরিয়েছে — ছোট করুন, তারপর কপি করা যাবে।
              </p>
            )}
            {scene.video && countDialogues(scene.story) > 0 && (
              <p
                data-testid="dialogue-check"
                className={`mt-1 text-sm ${missing.length ? "text-destructive" : "text-muted-foreground"}`}
              >
                {missing.length
                  ? `সংলাপ যাচাই: ${missing.length}টি লাইন ভিডিও প্রম্পটে হুবহু নেই — ${missing.map((l) => `"${l}"`).join(", ")}`
                  : "সংলাপ যাচাই: সব বাংলা সংলাপ হুবহু আছে ✓"}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-ghost"
              disabled={false}
              onClick={() => patchScene({ image: "", video: "" })}
            >
              আউটপুট মুছুন
            </button>
            <button
              className="btn btn-danger"
              disabled={false}
              onClick={clearAll}
            >
              সব মুছুন
            </button>
            <button className="btn btn-ghost"  onClick={downloadBackup}>
              JSON Backup ডাউনলোড
            </button>
            <button
              className="btn btn-ghost"
              disabled={false}
              onClick={() => restoreInput.current?.click()}
            >
              JSON Restore
            </button>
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
          </div>
        </section>

        </div>
      </div>
    </main>
  );
}

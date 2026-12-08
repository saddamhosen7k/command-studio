import { useEffect, useState } from "react";
import { toast } from "sonner";
import { deleteCharacter, listCharacters, nextCharacterRefId, saveCharacter, type CharacterProfile } from "@/lib/character-library";
import { parseCharacterProfiles, upsertProfilesByRefId } from "@/lib/character-import";

type Props = { selectedIds: string[]; onSelectedIdsChange: (ids: string[]) => void };
type DraftProfile = CharacterProfile & { gender?: string };
const makeId = () => typeof crypto !== "undefined" && "randomUUID" in crypto
  ? crypto.randomUUID() : "char-" + Date.now() + "-" + Math.random().toString(36).slice(2);

function emptyProfile(profiles: CharacterProfile[]): DraftProfile {
  const now = Date.now();
  return { id: makeId(), refId: nextCharacterRefId(profiles), characterId: "Character " + String(profiles.length + 1).padStart(2, "0"), name: "", role: "", appearance: "",
    gender: "", faceLock: "", ageLock: "", hair: "", skin: "", body: "", height: "",
    outfitLock: "", wardrobe: "", accessories: "", personality: "", bodyLanguage: "",
    bodyPositionLock: "", characterLock: "", voice: "", imageIds: [], createdAt: now, updatedAt: now };
}

const fields: Array<{ key: keyof DraftProfile; label: string; placeholder: string; wide?: boolean }> = [
  { key: "role", label: "গল্পে ভূমিকা", placeholder: "প্রধান চরিত্র / বন্ধু" },
  { key: "gender", label: "Gender", placeholder: "Male / Female" },
  { key: "ageLock", label: "Age Lock", placeholder: "নির্দিষ্ট বয়স বা দৃশ্যমান বয়সসীমা" },
  { key: "faceLock", label: "Face Lock", placeholder: "মুখের আকৃতি, চোখ, নাক, ঠোঁট ও স্থায়ী বৈশিষ্ট্য", wide: true },
  { key: "hair", label: "Hair Lock", placeholder: "চুলের রং, দৈর্ঘ্য, ধরন ও স্টাইল" },
  { key: "skin", label: "Skin Appearance", placeholder: "ত্বকের দৃশ্যমান রং ও texture" },
  { key: "body", label: "Body Lock", placeholder: "শরীরের গঠন ও অনুপাত" },
  { key: "height", label: "Height", placeholder: "উচ্চতা বা আনুমানিক উচ্চতা" },
  { key: "outfitLock", label: "Wardrobe / Outfit Lock", placeholder: "স্থায়ী পোশাক, রং ও ডিজাইন", wide: true },
  { key: "wardrobe", label: "Wardrobe Details", placeholder: "পোশাকের কাপড়, স্তর ও বিবরণ", wide: true },
  { key: "accessories", label: "Accessories", placeholder: "গয়না, জুতা, চশমা, অন্যান্য" },
  { key: "personality", label: "Personality", placeholder: "স্বভাব ও আচরণ" },
  { key: "bodyLanguage", label: "Body Language", placeholder: "চলার ধরন, অঙ্গভঙ্গি ও posture" },
  { key: "bodyPositionLock", label: "Body / Position Lock", placeholder: "শরীরের অবস্থান ও consistency" },
  { key: "characterLock", label: "Complete Character Lock", placeholder: "সব বৈশিষ্ট্য মিলিয়ে সম্পূর্ণ স্থায়ী Character Lock", wide: true },
  { key: "appearance", label: "অতিরিক্ত Appearance Notes", placeholder: "অন্য কোনো দৃশ্যমান স্থায়ী বৈশিষ্ট্য", wide: true },
  { key: "voice", label: "Voice Lock", placeholder: "কণ্ঠের পরিচয়, pitch, timbre, গতি, accent, pronunciation ও speaking style (যা জানা আছে)", wide: true },
];

export function CharacterReferenceLibrary({ selectedIds, onSelectedIdsChange }: Props) {
  const [profiles, setProfiles] = useState<DraftProfile[]>([]);
  const [draft, setDraft] = useState<DraftProfile | null>(null);
  const [importText, setImportText] = useState("");
  const [busy, setBusy] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  async function refresh() { setProfiles(await listCharacters() as DraftProfile[]); }
  useEffect(() => {
    const handleRestore = () => { void refresh().catch((error: unknown) => toast.error(error instanceof Error ? error.message : "লাইব্রেরি লোড হয়নি")); };
    window.addEventListener("spm-character-library-updated", handleRestore);
    void refresh().catch((error: unknown) => toast.error(error instanceof Error ? error.message : "লাইব্রেরি লোড হয়নি"));
    return () => window.removeEventListener("spm-character-library-updated", handleRestore);
  }, []);

  async function commit() {
    if (!draft?.name.trim()) { toast.error("Character Name লিখুন।"); return; }
    if (!draft.refId.trim()) { toast.error("REF-ID লিখুন।"); return; }
    
    setBusy(true);
    try {
      await saveCharacter({ ...draft, refId: draft.refId.trim().toUpperCase(), name: draft.name.trim(),
        gender: draft.gender?.trim() ?? "", voice: draft.voice.trim() });
      setDraft(null); await refresh();
      toast.success(draft.name + " Character Library-তে সংরক্ষিত হয়েছে।");
    } catch (error) { toast.error(error instanceof Error ? error.message : "সংরক্ষণ হয়নি"); }
    finally { setBusy(false); }
  }

  async function importProfiles() {
    const parsed = parseCharacterProfiles(importText);
    if (!parsed.profiles.length) { toast.error(parsed.rejected[0] ?? "কোনো Character Profile পাওয়া যায়নি।"); return; }
    setBusy(true);
    try {
      const existing = await listCharacters();
      const result = upsertProfilesByRefId(existing, parsed.profiles, Date.now(), makeId);
      for (const profile of result.changed) await saveCharacter(profile);
      setImportText(""); await refresh();
      toast.success(result.added + "টি নতুন, " + result.updated + "টি আপডেট হয়েছে।" + (parsed.rejected.length ? " " + parsed.rejected.length + "টি Block বাদ গেছে।" : ""));
    } catch (error) { toast.error(error instanceof Error ? error.message : "Bulk Import সম্পন্ন হয়নি।"); }
    finally { setBusy(false); }
  }

  async function removeProfile(profile: DraftProfile) {
    if (!confirm(profile.name + " মুছে ফেলবেন?")) return;
    await deleteCharacter(profile.id);
    onSelectedIdsChange(selectedIds.filter((id) => id !== profile.id));
    await refresh(); toast.success("চরিত্র মুছে ফেলা হয়েছে।");
  }

  return (
    <section className="card-blue space-y-3" aria-label="Character Reference Library">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 text-left"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="min-w-0">
          <span className="sec-title block">Character Library</span>
          <span className="hint block">এই গল্পের Character একবার নির্বাচন করুন · {profiles.length}টি Character</span>
        </span>
        <span className="shrink-0 text-sm font-semibold">{isOpen ? "বন্ধ করুন ▲" : "খুলুন ▼"}</span>
      </button>
      {isOpen && <>
      <p className="hint">ChatGPT থেকে Profile Bulk Import করুন অথবা একটি করে Character যোগ করুন। নিচে নির্বাচিত Character-গুলো এই Story-এর সব Scene-এর জন্য উপলভ্য থাকবে।</p>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" type="button" disabled={busy} onClick={() => setDraft(emptyProfile(profiles))}>+ Add Character</button>
        <button className="btn btn-ghost" type="button" onClick={() => document.getElementById("character-bulk-import")?.scrollIntoView({ behavior: "smooth", block: "center" })}>Bulk Import from ChatGPT</button>
      </div>

      {draft && <div className="rounded-lg border border-primary/30 bg-background/40 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong>Character {String(profiles.length + 1).padStart(2, "0")} — নতুন Profile</strong><span className="hint">সব তথ্য ChatGPT থেকে Paste করতে পারো</span></div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          <label className="block space-y-1"><span className="label">Character ID</span><input className="field" aria-label="Character ID" value={draft.characterId ?? ""} onChange={(e) => setDraft({ ...draft, characterId: e.target.value })} placeholder="Character 01" /></label>
          <label className="block space-y-1"><span className="label">REF-ID</span><input className="field" aria-label="REF-ID" value={draft.refId} onChange={(e) => setDraft({ ...draft, refId: e.target.value })} placeholder="REF-CHAR-001" /></label>
          <label className="block space-y-1 sm:col-span-1"><span className="label">Character Name</span><input className="field" aria-label="Character Name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="ChatGPT নির্ধারিত নাম" /></label>
          {fields.map((field) => <label key={String(field.key)} className={`block space-y-1 ${field.wide ? "sm:col-span-2 xl:col-span-3" : ""}`}>
            <span className="label">{field.label}</span>
            {field.key === "gender" ? <select className="field" aria-label="Gender" value={String(draft.gender ?? "")} onChange={(e) => setDraft({ ...draft, gender: e.target.value })}><option value="">নির্বাচন করুন</option><option value="Male">Male</option><option value="Female">Female</option></select>
              : <textarea className={`field ${field.wide ? "min-h-16" : "min-h-10"}`} aria-label={field.label} value={String(draft[field.key] ?? "")} onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })} placeholder={field.placeholder} rows={field.wide ? 2 : 1} />}
          </label>)}
        </div>
        <div className="flex flex-wrap gap-2"><button className="btn btn-primary" type="button" disabled={busy} onClick={() => void commit()}>{busy ? "সংরক্ষণ হচ্ছে..." : "Add / Save Character"}</button>
          <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => setDraft(null)}>বাতিল</button></div>
      </div>}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {profiles.map((profile) => <article key={profile.id} className="rounded-lg border border-border bg-background/40 p-3 space-y-2">
          <label className="flex items-start gap-2"><input type="checkbox" checked={selectedIds.includes(profile.id)} onChange={(e) => onSelectedIdsChange(e.target.checked ? [...selectedIds, profile.id] : selectedIds.filter((id) => id !== profile.id))} />
            <span className="min-w-0"><strong className="block truncate">{profile.name}</strong><span className="block text-xs text-muted-foreground">{profile.characterId ?? "Character"} · {profile.refId} · {profile.gender ?? "Gender not set"}{profile.ageLock ? " · " + profile.ageLock : ""}</span></span></label>
          {profile.role && <p className="text-xs text-muted-foreground">{profile.role}</p>}
          {profile.voice && <p className="text-xs"><strong>Voice:</strong> {profile.voice}</p>}
          <div className="flex gap-2"><button className="btn btn-ghost btn-sm" type="button" onClick={() => setDraft({ ...profile })}>Edit</button><button className="btn btn-danger btn-sm" type="button" onClick={() => void removeProfile(profile)}>Delete</button></div>
        </article>)}
      </div>

      <details id="character-bulk-import" className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer text-sm font-semibold">Bulk Character Import / Update — ChatGPT Output</summary>
        <p className="hint mt-2">Form Fill Copy থেকে ChatGPT যে [CHARACTER_PROFILES] Block তৈরি করবে, সম্পূর্ণ Block এখানে Paste করো। একই REF-ID থাকলে আগের Character Update হবে, Duplicate হবে না।</p>
        <textarea aria-label="Bulk Character Import" className="field mt-2 min-h-36 font-mono text-xs leading-relaxed" value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={"[CHARACTER_PROFILES]\nREF-ID: REF-CHAR-001\nCharacter Name: (ChatGPT generated)\nGender: Male / Female\nRole: ...\nAppearance: ...\nFace Lock: ...\nAge Lock: ...\nHair: ...\nSkin: ...\nBody: ...\nHeight: ...\nOutfit Lock: ...\nWardrobe: ...\nAccessories: ...\nPersonality: ...\nBody Language: ...\nBody / Position Lock: ...\nCharacter Lock: ...\nVoice Lock: ...\n\n=== CHARACTER ===\nREF-ID: REF-CHAR-002\nCharacter Name: ..."} />
        <button className="btn btn-accent mt-2" type="button" disabled={busy || !importText.trim()} onClick={() => void importProfiles()}>{busy ? "Import হচ্ছে..." : "সব Character Import / Update"}</button>
      </details>
      {profiles.length > 0 && <p className="hint">এই Character নির্বাচন পুরো Story-এর জন্য প্রযোজ্য। প্রতিটি Scene-এ আবার নির্বাচন করতে হবে না; Maker বর্তমান Scene-এর গল্প, সংলাপ ও কাজ দেখে শুধু প্রাসঙ্গিক Character ব্যবহার করবে।</p>}
      </>}
    </section>
  );
}

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { deleteCharacter, listCharacters, nextCharacterRefId, saveCharacter, saveCharacters, type CharacterProfile } from "@/lib/character-library";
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
  { key: "role", label: "Story Role", placeholder: "Lead / Friend" },
  { key: "gender", label: "Gender", placeholder: "Male / Female" },
  { key: "ageLock", label: "Age Lock", placeholder: "Exact age or visible age range" },
  { key: "faceLock", label: "Face Lock", placeholder: "Face shape, eyes, nose, lips, defining features", wide: true },
  { key: "hair", label: "Hair Lock", placeholder: "Hair color, length, texture, style" },
  { key: "skin", label: "Skin Appearance", placeholder: "Visible skin tone and texture" },
  { key: "body", label: "Body Lock", placeholder: "Body shape and proportions" },
  { key: "height", label: "Height", placeholder: "Height or estimated height" },
  { key: "outfitLock", label: "Wardrobe / Outfit Lock", placeholder: "Signature outfit, colors, design", wide: true },
  { key: "wardrobe", label: "Wardrobe Details", placeholder: "Fabric, layers, outfit details", wide: true },
  { key: "accessories", label: "Accessories", placeholder: "Jewelry, shoes, glasses, other items" },
  { key: "personality", label: "Personality", placeholder: "Traits and behavior" },
  { key: "bodyLanguage", label: "Body Language", placeholder: "Movement, gestures, posture" },
  { key: "bodyPositionLock", label: "Body / Position Lock", placeholder: "Body position and consistency" },
  { key: "characterLock", label: "Complete Character Lock", placeholder: "Complete consistent character description", wide: true },
  { key: "appearance", label: "Appearance Notes", placeholder: "Other visible defining features", wide: true },
  { key: "voice", label: "Voice Lock", placeholder: "Voice identity, pitch, timbre, pace, accent, pronunciation, speaking style", wide: true },
];

export function CharacterReferenceLibrary({ selectedIds, onSelectedIdsChange }: Props) {
  const [profiles, setProfiles] = useState<DraftProfile[]>([]);
  const [draft, setDraft] = useState<DraftProfile | null>(null);
  const [importText, setImportText] = useState("");
  const [importReport, setImportReport] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  async function refresh() { setProfiles(await listCharacters() as DraftProfile[]); }
  useEffect(() => {
    const handleRestore = () => { void refresh().catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Unable to load Character Library.")); };
    window.addEventListener("spm-character-library-updated", handleRestore);
    void refresh().catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Unable to load Character Library."));
    return () => window.removeEventListener("spm-character-library-updated", handleRestore);
  }, []);

  async function commit() {
    if (!draft?.name.trim()) { toast.error("Enter a Character Name."); return; }
    if (!draft.refId.trim()) { toast.error("Enter a REF-ID."); return; }
    
    setBusy(true);
    try {
      await saveCharacter({ ...draft, refId: draft.refId.trim().toUpperCase(), name: draft.name.trim(),
        gender: draft.gender?.trim() ?? "", voice: draft.voice.trim() });
      setDraft(null); await refresh();
      toast.success(draft.name + " saved to Character Library.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Save failed."); }
    finally { setBusy(false); }
  }

  async function importProfiles() {
    const parsed = parseCharacterProfiles(importText);
    setImportReport(parsed.rejected);
    if (!parsed.profiles.length) {
      toast.error(parsed.rejected[0] ?? "No Character Profiles found.");
      return;
    }
    setBusy(true);
    try {
      const existing = await listCharacters();
      const result = upsertProfilesByRefId(existing, parsed.profiles, Date.now(), makeId);
      await saveCharacters(result.changed);
      setImportText(""); await refresh();
      toast.success(result.added + " added, " + result.updated + " updated." + (parsed.rejected.length ? " " + parsed.rejected.length + " blocks skipped." : ""));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Bulk import failed.";
      setImportReport((current) => [...current, message]);
      toast.error(message);
    }
    finally { setBusy(false); }
  }

  async function removeProfile(profile: DraftProfile) {
    if (!confirm(profile.name + " — Delete this character?")) return;
    setBusy(true);
    try {
      await deleteCharacter(profile.id);
      onSelectedIdsChange(selectedIds.filter((id) => id !== profile.id));
      await refresh();
      toast.success("Character deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Character could not be deleted.");
    } finally {
      setBusy(false);
    }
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
          {isOpen && <span className="hint block">Select characters for this story · {profiles.length} Characters</span>}
        </span>
        <ChevronDown className={isOpen ? "h-5 w-5 shrink-0 rotate-180 transition-transform duration-200" : "h-5 w-5 shrink-0 transition-transform duration-200"} aria-hidden="true" />
      </button>
      {isOpen && <>
      {draft && <div className="rounded-lg border border-primary/30 bg-background/40 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong>Character {String(profiles.length + 1).padStart(2, "0")} — Edit Profile</strong><span className="hint">Update character details</span></div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          <label className="block space-y-1"><span className="label">Character ID</span><input className="field" aria-label="Character ID" value={draft.characterId ?? ""} onChange={(e) => setDraft({ ...draft, characterId: e.target.value })} placeholder="Character 01" /></label>
          <label className="block space-y-1"><span className="label">REF-ID</span><input className="field" aria-label="REF-ID" value={draft.refId} onChange={(e) => setDraft({ ...draft, refId: e.target.value })} placeholder="REF-CHAR-001" /></label>
          <label className="block space-y-1 sm:col-span-1"><span className="label">Character Name</span><input className="field" aria-label="Character Name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Character name" /></label>
          {fields.map((field) => <label key={String(field.key)} className={`block space-y-1 ${field.wide ? "sm:col-span-2 xl:col-span-3" : ""}`}>
            <span className="label">{field.label}</span>
            {field.key === "gender" ? <select className="field" aria-label="Gender" value={String(draft.gender ?? "")} onChange={(e) => setDraft({ ...draft, gender: e.target.value })}><option value="">Select</option><option value="Male">Male</option><option value="Female">Female</option></select>
              : <textarea className={`field ${field.wide ? "min-h-16" : "min-h-10"}`} aria-label={field.label} value={String(draft[field.key] ?? "")} onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })} placeholder={field.placeholder} rows={field.wide ? 2 : 1} />}
          </label>)}
        </div>
        <div className="flex flex-wrap gap-2"><button className="btn btn-primary" type="button" disabled={busy} onClick={() => void commit()}>{busy ? "Saving..." : "Save Character"}</button>
          <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => setDraft(null)}>Cancel</button></div>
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
        <summary className="cursor-pointer text-sm font-semibold">Character Import</summary>
        <p className="hint mt-2">Paste the complete [CHARACTER_PROFILES] block from ChatGPT. Matching REF-IDs update existing characters without creating duplicates.</p>
        <textarea aria-label="Bulk Character Import" className="field mt-2 min-h-36 font-mono text-xs leading-relaxed" value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={"[CHARACTER_PROFILES]\nREF-ID: REF-CHAR-001\nCharacter Name: (ChatGPT generated)\nGender: Male / Female\nRole: ...\nAppearance: ...\nFace Lock: ...\nAge Lock: ...\nHair: ...\nSkin: ...\nBody: ...\nHeight: ...\nOutfit Lock: ...\nWardrobe: ...\nAccessories: ...\nPersonality: ...\nBody Language: ...\nBody / Position Lock: ...\nCharacter Lock: ...\nVoice Lock: ...\n\n=== CHARACTER ===\nREF-ID: REF-CHAR-002\nCharacter Name: ..."} />
        <button className="btn btn-accent mt-2" type="button" disabled={busy || !importText.trim()} onClick={() => void importProfiles()}>{busy ? "Importing..." : "Import Characters"}</button>
        {importReport.length > 0 && <div className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs" role="alert">
          <strong>Import report — {importReport.length} issue(s)</strong>
          <ul className="mt-1 list-disc space-y-1 pl-4">{importReport.map((item, index) => <li key={index}>{item}</li>)}</ul>
          <button className="btn btn-ghost btn-sm mt-2" type="button" onClick={() => setImportReport([])}>Clear report</button>
        </div>}
      </details>
      {profiles.length > 0 && <p className="hint">Selected characters are available across the story. The Maker uses only relevant characters for each scene.</p>}
      </>}
    </section>
  );
}

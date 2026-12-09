export type CharacterProfile = {
  id: string;
  refId: string;
  characterId?: string;
  name: string;
  gender?: string;
  role: string;
  appearance: string;
  faceLock?: string;
  ageLock?: string;
  outfitLock?: string;
  bodyPositionLock?: string;
  characterLock?: string;
  hair?: string;
  skin?: string;
  body?: string;
  height?: string;
  wardrobe?: string;
  accessories?: string;
  personality?: string;
  bodyLanguage?: string;
  /** Voice Lock: tone, depth, speed, accent, pronunciation. */
  voice: string;
  imageIds: string[];
  createdAt: number;
  updatedAt: number;
};

type StoredImage = { id: string; profileId: string; blob: Blob; name: string; createdAt: number };
const DB_NAME = "story-prompt-maker-character-library";
const DB_VERSION = 1;
const PROFILES = "profiles";
const IMAGES = "images";

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("এই ব্রাউজারে IndexedDB সমর্থিত নয়।"));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROFILES)) db.createObjectStore(PROFILES, { keyPath: "id" });
      if (!db.objectStoreNames.contains(IMAGES)) {
        const store = db.createObjectStore(IMAGES, { keyPath: "id" });
        store.createIndex("profileId", "profileId", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("লোকাল লাইব্রেরি খোলা যায়নি।"));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("লোকাল ডেটা পড়া যায়নি।"));
  });
}

export async function listCharacters(): Promise<CharacterProfile[]> {
  const db = await openDb();
  try {
    const rows = await requestResult(db.transaction(PROFILES, "readonly").objectStore(PROFILES).getAll()) as CharacterProfile[];
    return rows.sort((a, b) => a.refId.localeCompare(b.refId));
  } finally { db.close(); }
}

export function normalizeCharacterRefId(refId: string): string {
  return refId.trim().toUpperCase();
}

export function assertUniqueCharacterRefId(
  profiles: CharacterProfile[],
  candidate: Pick<CharacterProfile, "id" | "refId">,
): void {
  const normalized = normalizeCharacterRefId(candidate.refId);
  if (!normalized) throw new Error("REF-ID খালি রাখা যাবে না।");
  const duplicate = profiles.find(
    (profile) => profile.id !== candidate.id && normalizeCharacterRefId(profile.refId) === normalized,
  );
  if (duplicate) {
    throw new Error(`REF-ID ${normalized} ইতিমধ্যে "${duplicate.name}" চরিত্রে ব্যবহার করা হয়েছে। প্রতিটি Character-এর জন্য আলাদা REF-ID দিন।`);
  }
}

export async function saveCharacter(profile: CharacterProfile): Promise<void> {
  await saveCharacters([profile]);
}

/** Validate and save a group of profiles in one IndexedDB transaction. */
export async function saveCharacters(profilesToSave: CharacterProfile[]): Promise<void> {
  if (!profilesToSave.length) return;
  const working = await listCharacters();
  for (const profile of profilesToSave) {
    const normalizedProfile = { ...profile, refId: normalizeCharacterRefId(profile.refId) };
    assertUniqueCharacterRefId(working, normalizedProfile);
    const existingIndex = working.findIndex((item) => item.id === normalizedProfile.id);
    if (existingIndex >= 0) working[existingIndex] = normalizedProfile;
    else working.push(normalizedProfile);
  }
  const db = await openDb();
  try {
    const tx = db.transaction(PROFILES, "readwrite");
    const store = tx.objectStore(PROFILES);
    const updatedAt = Date.now();
    for (const profile of profilesToSave) {
      store.put({ ...profile, refId: normalizeCharacterRefId(profile.refId), updatedAt });
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Character Import সংরক্ষণ হয়নি।"));
      tx.onabort = () => reject(tx.error ?? new Error("Character Import বাতিল হয়েছে; কোনো Profile সংরক্ষণ হয়নি।"));
    });
  } finally { db.close(); }
}

export async function deleteCharacter(id: string): Promise<void> {
  const db = await openDb();
  try {
    // Legacy image records are intentionally left untouched. The current library is text-only.
    const tx = db.transaction(PROFILES, "readwrite");
    tx.objectStore(PROFILES).delete(id);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("চরিত্র মুছে ফেলা যায়নি।"));
      tx.onabort = () => reject(tx.error ?? new Error("চরিত্র মুছে ফেলা বাতিল হয়েছে।"));
    });
  } finally { db.close(); }
}

export async function addCharacterImage(profileId: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("শুধু Image ফাইল যোগ করা যাবে।");
  const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `img-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const db = await openDb();
  try {
    const tx = db.transaction(IMAGES, "readwrite");
    tx.objectStore(IMAGES).put({ id, profileId, blob: file, name: file.name, createdAt: Date.now() } satisfies StoredImage);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("ছবি সংরক্ষণ হয়নি।"));
      tx.onabort = () => reject(tx.error ?? new Error("ছবি সংরক্ষণ বাতিল হয়েছে।"));
    });
    return id;
  } finally { db.close(); }
}

export async function getCharacterImages(profileId: string): Promise<Array<{ id: string; name: string; blob: Blob }>> {
  const db = await openDb();
  try {
    const rows = await requestResult(db.transaction(IMAGES, "readonly").objectStore(IMAGES).index("profileId").getAll(IDBKeyRange.only(profileId))) as StoredImage[];
    return rows.map(({ id, name, blob }) => ({ id, name, blob }));
  } finally { db.close(); }
}

export async function deleteCharacterImage(id: string): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(IMAGES, "readwrite");
    tx.objectStore(IMAGES).delete(id);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("ছবি মুছে ফেলা যায়নি।"));
    });
  } finally { db.close(); }
}

export function nextCharacterRefId(profiles: CharacterProfile[]): string {
  const used = new Set(profiles.map((p) => p.refId.toUpperCase()));
  let n = 1;
  while (used.has(`REF-CHAR-${String(n).padStart(3, "0")}`)) n++;
  return `REF-CHAR-${String(n).padStart(3, "0")}`;
}


export type CharacterLibraryBackup = {
  profiles: CharacterProfile[];
  images: Array<{ id: string; profileId: string; name: string; type: string; data: string }>;
};


function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Export only text profiles. Legacy image blobs remain local and are not displayed or used. */
export async function exportCharacterLibrary(): Promise<CharacterLibraryBackup> {
  const db = await openDb();
  try {
    const profiles = await requestResult(
      db.transaction(PROFILES, "readonly").objectStore(PROFILES).getAll(),
    ) as CharacterProfile[];
    return {
      profiles: profiles.map((profile) => ({ ...profile, imageIds: [] })),
      images: [],
    };
  } finally {
    db.close();
  }
}

/** Restore the complete character library atomically, replacing the existing local library. */
export async function restoreCharacterLibrary(backup: CharacterLibraryBackup): Promise<void> {
  const seenRefIds = new Set<string>();
  const seenProfileIds = new Set<string>();
  for (const profile of backup.profiles) {
    if (!profile.id.trim() || seenProfileIds.has(profile.id)) {
      throw new Error(`Character Library Backup-এ Duplicate বা খালি Internal Character ID পাওয়া গেছে: ${profile.id || "(খালি)"}।`);
    }
    seenProfileIds.add(profile.id);
    const normalized = normalizeCharacterRefId(profile.refId);
    if (!normalized || seenRefIds.has(normalized)) {
      throw new Error(`Character Library Backup-এ REF-ID ${normalized || "(খালি)"} একাধিকবার আছে বা খালি। প্রতিটি Character-এর REF-ID আলাদা করুন।`);
    }
    seenRefIds.add(normalized);
  }
  const profileIds = new Set(backup.profiles.map((profile) => profile.id));
  if (backup.profiles.length > 100 || backup.images.length > 500) {
    throw new Error("Backup-এ চরিত্র বা ছবির সংখ্যা অনুমোদিত সীমার বেশি।");
  }
  const seenImageIds = new Set<string>();
  const decoded = backup.images.map((image) => {
    if (!image.id.trim() || seenImageIds.has(image.id)) throw new Error("Backup-এ Duplicate বা খালি Reference Image ID পাওয়া গেছে।");
    seenImageIds.add(image.id);
    if (!profileIds.has(image.profileId)) throw new Error("Backup-এর একটি ছবি অজানা চরিত্রের সঙ্গে যুক্ত।");
    if (image.data.length > 20_000_000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(image.data)) {
      throw new Error("একটি Reference ছবির Backup ডেটা সঠিক নয় বা খুব বড়।");
    }
    if (!image.type.startsWith("image/")) throw new Error("Backup-এ অবৈধ Reference ছবির ধরন পাওয়া গেছে।");
    const bytes = base64ToBytes(image.data);
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    return {
      id: image.id,
      profileId: image.profileId,
      name: image.name,
      blob: new Blob([buffer], { type: image.type }),
      createdAt: Date.now(),
    } satisfies StoredImage;
  });
  const db = await openDb();
  try {
    // A text-only backup must not erase legacy image blobs already stored in IndexedDB.
    const stores = decoded.length ? [PROFILES, IMAGES] : [PROFILES];
    const tx = db.transaction(stores, "readwrite");
    const profileStore = tx.objectStore(PROFILES);
    profileStore.clear();
    for (const profile of backup.profiles) profileStore.put({ ...profile, imageIds: profile.imageIds ?? [] });
    if (decoded.length) {
      const imageStore = tx.objectStore(IMAGES);
      imageStore.clear();
      for (const image of decoded) imageStore.put(image);
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Character Library Restore হয়নি।"));
      tx.onabort = () => reject(tx.error ?? new Error("Character Library Restore বাতিল হয়েছে।"));
    });
  } finally {
    db.close();
  }
}

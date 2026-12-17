import type { Shot } from "./save";

type StoredShot = Shot & {
  blob: Blob;
  created: number;
};

const DB_NAME = "moxiebooth";
const DB_VERSION = 1;
const urls = new Map<string, string>();
// Last-resort in-memory gallery if IndexedDB is blocked or full.
const temporary = new Map<string, StoredShot>();
let dbPromise: Promise<IDBDatabase> | undefined;
let sequence = 0;

export const isBrowserShot = (id: string) => id.startsWith("local-");
export const browserMediaUrl = (id: string) => urls.get(id);

function openDb() {
  if (!("indexedDB" in window)) throw Error("Browser storage unavailable");
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("shots"))
        db.createObjectStore("shots", { keyPath: "id" });
      if (!db.objectStoreNames.contains("meta"))
        db.createObjectStore("meta", { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || Error("Browser storage unavailable"));
    request.onblocked = () => reject(Error("Browser storage blocked"));
  }).catch((error) => {
    dbPromise = undefined;
    throw error;
  });
  return dbPromise;
}

function requestResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || Error("Browser storage unavailable"));
  });
}

function transactionDone(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error || Error("Browser storage unavailable"));
    transaction.onabort = () =>
      reject(transaction.error || Error("Browser storage unavailable"));
  });
}

function remember(shot: StoredShot): Shot {
  if (!urls.has(shot.id)) urls.set(shot.id, URL.createObjectURL(shot.blob));
  return {
    id: shot.id,
    enhanced: null,
    state: "ready",
    frames: shot.frames || null,
    created: shot.created,
    temporary: shot.temporary,
  };
}

export async function listBrowserShots(): Promise<Shot[]> {
  let stored: StoredShot[] = [];
  try {
    const db = await openDb();
    const transaction = db.transaction("shots", "readonly");
    stored = await requestResult(
      transaction.objectStore("shots").getAll() as IDBRequest<StoredShot[]>,
    );
  } catch (error) {
    console.warn("Persistent gallery unavailable", error);
    if (!temporary.size) throw error;
  }
  return [...stored, ...temporary.values()].sort((a, b) => b.created - a.created).map(remember);
}

export async function saveBrowserShot(
  blob: Blob,
  extension: "jpg" | "mp4" | "webm",
  frames: string[] | null = null,
  countPhoto = false,
): Promise<Shot & { count?: number }> {
  const created = Date.now();
  if (!blob.size) throw Error("Empty capture");
  const unique = crypto.randomUUID?.() || `${Math.random().toString(36).slice(2)}-${sequence++}`;
  const id = `local-${created}-${unique}.${extension}`;
  const shot: StoredShot = {
    id,
    enhanced: null,
    state: "ready",
    frames,
    blob,
    created,
  };
  let count: number | undefined;
  try {
    const db = await openDb();
    const transaction = db.transaction(["shots", "meta"], "readwrite");
    const done = transactionDone(transaction);
    const update = new Promise<void>((resolve, reject) => {
      transaction.objectStore("shots").put(shot);
      if (!countPhoto) { resolve(); return; }
      const meta = transaction.objectStore("meta");
      const request = meta.get("photoCount");
      request.onsuccess = () => {
        try {
          count = (request.result?.value || 0) + 1;
          meta.put({ key: "photoCount", value: count });
          resolve();
        } catch (error) { reject(error); transaction.abort(); }
      };
      request.onerror = () => reject(request.error);
    });
    await Promise.all([done, update]);
  } catch (error) {
    console.warn("Capture retained temporarily; persistent storage failed", error);
    shot.temporary = true;
    temporary.set(id, shot);
    return remember(shot);
  }
  void navigator.storage?.persist?.().catch(() => false);
  return { ...remember(shot), count };
}

export async function deleteBrowserShot(id: string) {
  if (!temporary.delete(id)) {
    const db = await openDb();
    const transaction = db.transaction("shots", "readwrite");
    const done = transactionDone(transaction);
    transaction.objectStore("shots").delete(id);
    await done;
  }
  const url = urls.get(id);
  if (url) URL.revokeObjectURL(url);
  urls.delete(id);
}

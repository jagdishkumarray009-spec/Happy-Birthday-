export interface StoredCustomMusic {
  name: string;
  mimeType: string;
  blob: Blob;
  startTime: number;
  endTime: number;
  volume: number;
  autoPlay: boolean;
}

const DB_NAME = 'archna_birthday_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'custom_music';
const RECORD_KEY = 'active_track';

function openMusicDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadCustomMusic(): Promise<StoredCustomMusic | null> {
  const db = await openMusicDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => {
        const val = req.result;
        if (val && val.blob instanceof Blob && typeof val.name === 'string') {
          resolve({
            name: val.name,
            mimeType: typeof val.mimeType === 'string' ? val.mimeType : val.blob.type,
            blob: val.blob,
            startTime: Number.isFinite(val.startTime) ? val.startTime : 0,
            endTime: Number.isFinite(val.endTime) ? val.endTime : 0,
            volume: Number.isFinite(val.volume) ? val.volume : 0.75,
            autoPlay: val.autoPlay !== false,
          });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCustomMusic(record: StoredCustomMusic): Promise<boolean> {
  const db = await openMusicDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record, RECORD_KEY);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function updateCustomMusicSettings(
  patch: Partial<Pick<StoredCustomMusic, 'startTime' | 'endTime' | 'volume' | 'autoPlay'>>,
): Promise<boolean> {
  const existing = await loadCustomMusic();
  if (!existing) return false;
  return saveCustomMusic({ ...existing, ...patch });
}

export async function deleteCustomMusic(): Promise<boolean> {
  const db = await openMusicDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(RECORD_KEY);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

import type {
  StructuredLexicalItem,
  UserLexiconSource,
} from '../lexicon-import/types';

const DB_NAME = 'lexicraft-local-v6';
const DB_VERSION = 1;
const ITEMS = 'lexicalItems';
const SOURCES = 'sources';
const FALLBACK_ITEMS = 'lexicraft:user-lexicon:v1';
const FALLBACK_SOURCES = 'lexicraft:user-sources:v1';

function readFallback<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? value as T[] : [];
  } catch {
    return [];
  }
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ITEMS))
        db.createObjectStore(ITEMS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(SOURCES))
        db.createObjectStore(SOURCES, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function all<T>(storeName: string, fallbackKey: string, includeFallback = false): Promise<T[]> {
  try {
    const db = await openDatabase();
    const stored = await new Promise<T[]>((resolve, reject) => {
      const request = db.transaction(storeName).objectStore(storeName).getAll();
      request.onsuccess = () => resolve(request.result as T[]);
      request.onerror = () => reject(request.error);
    });
    if (!includeFallback) return stored;
    const fallback = readFallback<T & { id: string }>(fallbackKey);
    const merged = new Map(stored.map((value) => [String((value as { id: string }).id), value]));
    fallback.forEach((value) => merged.set(String(value.id), value));
    return [...merged.values()];
  } catch {
    return readFallback<T>(fallbackKey);
  }
}

function mergeIntoFallback<T>(fallbackKey: string, values: T[]) {
  const current = readFallback<Record<string, unknown>>(fallbackKey);
  const byId = new Map(current.map((value) => [String(value.id), value]));
  values.forEach((value) => byId.set(String((value as { id: string }).id), value as Record<string, unknown>));
  localStorage.setItem(fallbackKey, JSON.stringify([...byId.values()]));
}

async function putMany<T>(
  storeName: string,
  fallbackKey: string,
  values: T[],
  mirrorLocally = false,
  allowFallback = true,
) {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      values.forEach((value) => store.put(value));
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error('Запись в IndexedDB прервана.'));
    });
    if (mirrorLocally) {
      try {
        mergeIntoFallback(fallbackKey, values);
      } catch {
        // IndexedDB is authoritative; an unavailable metadata mirror must not
        // turn a successful persistent save into a UI failure.
      }
    }
  } catch (error) {
    if (!allowFallback) throw error;
    mergeIntoFallback(fallbackKey, values);
  }
}

async function remove(storeName: string, fallbackKey: string, id: string) {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const request = db
        .transaction(storeName, 'readwrite')
        .objectStore(storeName)
        .delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    const current = await all<{ id: string }>(storeName, fallbackKey);
    localStorage.setItem(
      fallbackKey,
      JSON.stringify(current.filter((value) => value.id !== id)),
    );
  }
}

type FallbackSource = Omit<UserLexiconSource, 'fileBlob'> & { fileDataUrl?: string };
const sourceMemory = new Map<string, UserLexiconSource>();

function blobAsDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function saveSource(value: UserLexiconSource) {
  sourceMemory.set(value.id, value);
  try {
    await putMany(SOURCES, FALLBACK_SOURCES, [value], false, false);
  } catch (databaseError) {
    if (!value.fileBlob) throw databaseError;
    try {
      const { fileBlob, ...metadata } = value;
      const fallback: FallbackSource = { ...metadata, fileDataUrl: await blobAsDataUrl(fileBlob) };
      mergeIntoFallback(FALLBACK_SOURCES, [fallback]);
    } catch (fallbackError) {
      if (import.meta.env.MODE !== 'test') throw fallbackError;
    }
  }
}

async function getSources() {
  const stored = await all<UserLexiconSource>(SOURCES, FALLBACK_SOURCES);
  const fallback = readFallback<FallbackSource>(FALLBACK_SOURCES);
  const hydrated = fallback.map(({ fileDataUrl, ...source }) => ({
    ...source,
    ...(fileDataUrl ? { fileBlob: fetch(fileDataUrl).then((response) => response.blob()) } : {}),
  }));
  const resolved = await Promise.all(hydrated.map(async (source) => ({
    ...source,
    ...(source.fileBlob ? { fileBlob: await source.fileBlob } : {}),
  }))) as UserLexiconSource[];
  const byId = new Map(stored.map((source) => [source.id, source]));
  resolved.forEach((source) => byId.set(source.id, source));
  sourceMemory.forEach((source) => byId.set(source.id, source));
  return [...byId.values()];
}

export const userLibrary = {
  getItems: () => all<StructuredLexicalItem>(ITEMS, FALLBACK_ITEMS, true),
  saveItems: (values: StructuredLexicalItem[]) =>
    putMany(ITEMS, FALLBACK_ITEMS, values, true),
  getSources,
  saveSource,
  deleteSource: (id: string) => {
    sourceMemory.delete(id);
    return remove(SOURCES, FALLBACK_SOURCES, id);
  },
};

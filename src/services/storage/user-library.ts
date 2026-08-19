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
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Локальная база данных не ответила вовремя.'));
    }, 3000);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ITEMS))
        db.createObjectStore(ITEMS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(SOURCES))
        db.createObjectStore(SOURCES, { keyPath: 'id' });
    };
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve(request.result);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(request.error);
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error('Локальная база данных заблокирована другой вкладкой.'));
    };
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

function compactSourceFallback() {
  const sources = readFallback<FallbackSource>(FALLBACK_SOURCES).map((source) => {
    const metadata = { ...source };
    delete metadata.fileDataUrl;
    return metadata;
  });
  try {
    localStorage.setItem(FALLBACK_SOURCES, JSON.stringify(sources));
  } catch {
    localStorage.removeItem(FALLBACK_SOURCES);
  }
}

async function saveLexicalItems(values: StructuredLexicalItem[]) {
  try {
    await putMany(ITEMS, FALLBACK_ITEMS, values, true);
  } catch {
    compactSourceFallback();
    mergeIntoFallback(FALLBACK_ITEMS, values);
  }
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

const opfsFileName = (id: string) => `${id.replace(/[^a-z0-9-]+/gi, '-')}.bin`;

async function saveBlobToOpfs(id: string, blob: Blob) {
  if (!navigator.storage?.getDirectory) throw new Error('OPFS недоступно.');
  const root = await navigator.storage.getDirectory();
  const name = opfsFileName(id);
  const handle = await root.getFileHandle(name, { create: true });
  const writer = await handle.createWritable();
  await writer.write(blob);
  await writer.close();
  return name;
}

async function readBlobFromOpfs(name: string) {
  const root = await navigator.storage.getDirectory();
  return (await root.getFileHandle(name)).getFile();
}

async function removeBlobFromOpfs(name?: string) {
  if (!name || !navigator.storage?.getDirectory) return;
  try {
    const root = await navigator.storage.getDirectory();
    await root.removeEntry(name);
  } catch {
    // The metadata can still be removed when the physical file is absent.
  }
}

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
  if (value.fileBlob && value.fileBlob.size > 4 * 1024 * 1024) {
    try {
      const { fileBlob, ...metadata } = value;
      const opfsPath = await saveBlobToOpfs(value.id, fileBlob);
      const persisted: UserLexiconSource = { ...metadata, opfsPath };
      compactSourceFallback();
      try {
        await putMany(SOURCES, FALLBACK_SOURCES, [persisted], false, false);
      } catch {
        mergeIntoFallback(FALLBACK_SOURCES, [persisted]);
      }
      return;
    } catch {
      // Continue with IndexedDB/Data URL storage in browsers without OPFS.
    }
  }
  try {
    await putMany(SOURCES, FALLBACK_SOURCES, [value], false, false);
  } catch (databaseError) {
    if (!value.fileBlob) throw databaseError;
    try {
      const { fileBlob, ...metadata } = value;
      const opfsPath = await saveBlobToOpfs(value.id, fileBlob);
      compactSourceFallback();
      const fallback: FallbackSource = { ...metadata, opfsPath };
      mergeIntoFallback(FALLBACK_SOURCES, [fallback]);
    } catch (opfsError) {
      try {
        const { fileBlob, ...metadata } = value;
        const fallback: FallbackSource = { ...metadata, fileDataUrl: await blobAsDataUrl(fileBlob) };
        mergeIntoFallback(FALLBACK_SOURCES, [fallback]);
      } catch (fallbackError) {
        if (import.meta.env.MODE !== 'test') throw new AggregateError(
          [databaseError, opfsError, fallbackError],
          'Файл не удалось записать ни в одно локальное хранилище.',
          { cause: fallbackError },
        );
      }
    }
  }
}

async function getSources() {
  const stored = await all<UserLexiconSource>(SOURCES, FALLBACK_SOURCES);
  const fallback = readFallback<FallbackSource>(FALLBACK_SOURCES);
  const byId = new Map<string, UserLexiconSource | FallbackSource>();
  stored.forEach((source) => byId.set(source.id, source));
  fallback.forEach((source) => byId.set(source.id, source));
  const resolved = await Promise.all([...byId.values()].map(async (source) => {
    if ('fileBlob' in source && source.fileBlob) return source as UserLexiconSource;
    if (source.opfsPath) return { ...source, fileBlob: await readBlobFromOpfs(source.opfsPath) } as UserLexiconSource;
    const fileDataUrl = 'fileDataUrl' in source ? source.fileDataUrl : undefined;
    if (fileDataUrl) return { ...source, fileBlob: await (await fetch(fileDataUrl)).blob() } as UserLexiconSource;
    return source as UserLexiconSource;
  }));
  const hydratedById = new Map(resolved.map((source) => [source.id, source]));
  sourceMemory.forEach((source) => hydratedById.set(source.id, source));
  return [...hydratedById.values()];
}

export const userLibrary = {
  getItems: () => all<StructuredLexicalItem>(ITEMS, FALLBACK_ITEMS, true),
  saveItems: saveLexicalItems,
  getSources,
  saveSource,
  deleteSource: async (id: string) => {
    const source = (await getSources()).find((entry) => entry.id === id);
    sourceMemory.delete(id);
    await removeBlobFromOpfs(source?.opfsPath);
    return remove(SOURCES, FALLBACK_SOURCES, id);
  },
};

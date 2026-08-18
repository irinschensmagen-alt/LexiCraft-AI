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

async function all<T>(storeName: string, fallbackKey: string): Promise<T[]> {
  try {
    const db = await openDatabase();
    return await new Promise<T[]>((resolve, reject) => {
      const request = db.transaction(storeName).objectStore(storeName).getAll();
      request.onsuccess = () => resolve(request.result as T[]);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return JSON.parse(localStorage.getItem(fallbackKey) ?? '[]') as T[];
  }
}

async function putMany<T>(storeName: string, fallbackKey: string, values: T[]) {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      values.forEach((value) => store.put(value));
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } catch {
    const current = await all<Record<string, unknown>>(storeName, fallbackKey);
    const byId = new Map(current.map((value) => [String(value.id), value]));
    values.forEach((value) =>
      byId.set(
        String((value as { id: string }).id),
        value as Record<string, unknown>,
      ),
    );
    localStorage.setItem(fallbackKey, JSON.stringify([...byId.values()]));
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

export const userLibrary = {
  getItems: () => all<StructuredLexicalItem>(ITEMS, FALLBACK_ITEMS),
  saveItems: (values: StructuredLexicalItem[]) =>
    putMany(ITEMS, FALLBACK_ITEMS, values),
  getSources: () => all<UserLexiconSource>(SOURCES, FALLBACK_SOURCES),
  saveSource: (value: UserLexiconSource) =>
    putMany(SOURCES, FALLBACK_SOURCES, [value]),
  deleteSource: (id: string) => remove(SOURCES, FALLBACK_SOURCES, id),
};

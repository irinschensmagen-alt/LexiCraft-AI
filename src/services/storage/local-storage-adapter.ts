import { assertSupportedSchema } from './migrations';
import type { StorageAdapter, StoredEntity } from './storage-adapter';

export class LocalStorageAdapter implements StorageAdapter {
  async get<T extends StoredEntity>(key: string): Promise<T | null> {
    const rawValue = localStorage.getItem(key);
    if (rawValue === null) return null;

    const value = JSON.parse(rawValue) as T;
    assertSupportedSchema(value);
    return value;
  }

  async set<T extends StoredEntity>(key: string, value: T): Promise<void> {
    assertSupportedSchema(value);
    localStorage.setItem(key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    localStorage.removeItem(key);
  }

  async listKeys(prefix = ''): Promise<string[]> {
    return Object.keys(localStorage).filter((key) => key.startsWith(prefix));
  }
}

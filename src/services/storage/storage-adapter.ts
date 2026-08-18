export interface StoredEntity {
  schemaVersion: number;
}

export interface StorageAdapter {
  get<T extends StoredEntity>(key: string): Promise<T | null>;
  set<T extends StoredEntity>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  listKeys(prefix?: string): Promise<string[]>;
}

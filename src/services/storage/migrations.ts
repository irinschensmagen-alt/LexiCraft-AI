import type { StoredEntity } from './storage-adapter';

export const CURRENT_SCHEMA_VERSION = 1 as const;

export function assertSupportedSchema(entity: StoredEntity): void {
  if (entity.schemaVersion !== CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported storage schema version: ${entity.schemaVersion}`,
    );
  }
}

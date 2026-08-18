import { beforeEach, describe, expect, it } from 'vitest';
import { LocalStorageAdapter } from '../services/storage/local-storage-adapter';

describe('LocalStorageAdapter', () => {
  const adapter = new LocalStorageAdapter();

  beforeEach(() => localStorage.clear());

  it('round-trips a versioned entity', async () => {
    const entity = { schemaVersion: 1, id: 'session-1' };
    await adapter.set('session-1', entity);
    await expect(adapter.get('session-1')).resolves.toEqual(entity);
  });

  it('rejects an unsupported schema version', async () => {
    localStorage.setItem('legacy', JSON.stringify({ schemaVersion: 0 }));
    await expect(adapter.get('legacy')).rejects.toThrow(
      'Unsupported storage schema version',
    );
  });
});

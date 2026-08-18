export const STORAGE_NAMESPACE = 'lexicraft:v1';

export const storageKeys = {
  gameSession: (id: string) => `${STORAGE_NAMESPACE}:game-session:${id}`,
  studentAttempt: (id: string) => `${STORAGE_NAMESPACE}:student-attempt:${id}`,
  studentResult: (id: string) => `${STORAGE_NAMESPACE}:student-result:${id}`,
  settings: `${STORAGE_NAMESPACE}:settings`,
} as const;

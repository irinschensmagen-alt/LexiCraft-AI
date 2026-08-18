import type {
  RuntimeAssignment,
  RuntimeResult,
} from '../domain/runtime/runtime.types';
const ASSIGNMENTS = 'lexicraft:assignments:v1',
  RESULTS = 'lexicraft:results:v1';
function read<T>(key: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]') as T[];
  } catch {
    return [];
  }
}
function write<T>(key: string, values: T[]) {
  localStorage.setItem(key, JSON.stringify(values));
}
export function saveAssignment(value: RuntimeAssignment) {
  const values = read<RuntimeAssignment>(ASSIGNMENTS);
  write(ASSIGNMENTS, [value, ...values.filter((item) => item.id !== value.id)]);
  return value;
}
export function getAssignment(id: string) {
  const item = read<RuntimeAssignment>(ASSIGNMENTS).find(
    (entry) => entry.id === id,
  );
  if (!item) return null;
  return {
    ...item,
    teacherId: item.teacherId ?? 'local-teacher',
    classId: item.classId ?? null,
    studentIds: item.studentIds ?? [],
    controlFormat:
      item.controlFormat ??
      (item.template.startsWith('dictation')
        ? 'dictation'
        : item.template === 'findPair' || item.template === 'buildWord'
          ? 'gameExercise'
          : 'game'),
    deadline: item.deadline ?? null,
  };
}
export function getAssignments() {
  return read<RuntimeAssignment>(ASSIGNMENTS)
    .map((item) => getAssignment(item.id)!)
    .filter(Boolean);
}
export function markPreviewComplete(id: string) {
  const assignment = getAssignment(id);
  if (!assignment) return null;
  return saveAssignment({ ...assignment, previewCompleted: true });
}
export function publishAssignment(id: string) {
  const assignment = getAssignment(id);
  if (!assignment || !assignment.previewCompleted) return null;
  return saveAssignment({ ...assignment, status: 'published' });
}
export function saveStudentResult(value: RuntimeResult) {
  const values = read<RuntimeResult>(RESULTS);
  write(RESULTS, [value, ...values.filter((item) => item.id !== value.id)]);
  window.dispatchEvent(new Event('lexicraft:results'));
}
export function getStudentResults() {
  return read<RuntimeResult>(RESULTS);
}
export function updateStudentResult(id: string, patch: Partial<RuntimeResult>) {
  const values = read<RuntimeResult>(RESULTS);
  const current = values.find((item) => item.id === id);
  if (!current) return null;
  const updated = { ...current, ...patch };
  write(RESULTS, [updated, ...values.filter((item) => item.id !== id)]);
  window.dispatchEvent(new Event('lexicraft:results'));
  return updated;
}

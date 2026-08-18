import type { SchoolClass } from '../domain/classroom/classroom.types';

const KEY = 'lexicraft:classes:v1';
function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as SchoolClass[];
  } catch {
    return [];
  }
}
export function getClasses() {
  return read();
}
export function saveClass(value: SchoolClass) {
  const classes = read();
  localStorage.setItem(
    KEY,
    JSON.stringify([
      value,
      ...classes.filter((entry) => entry.id !== value.id),
    ]),
  );
  window.dispatchEvent(new Event('lexicraft:classes'));
  return value;
}
export function deleteClass(id: string) {
  localStorage.setItem(KEY, JSON.stringify(read().filter((entry) => entry.id !== id)));
  window.dispatchEvent(new Event('lexicraft:classes'));
}
export function getStudent(studentId: string) {
  return (
    read()
      .flatMap((entry) => entry.students)
      .find((student) => student.id === studentId) ?? null
  );
}
export function parseStudents(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [surname = '', name = '', patronymic = '', email = ''] = line
        .split(/\t|;|,/)
        .map((part) => part.trim());
      const id = `student-${Date.now().toString(36)}-${index + 1}`;
      return {
        id,
        surname,
        name,
        ...(patronymic ? { patronymic } : {}),
        ...(email ? { email } : {}),
        code: id.slice(-8).toUpperCase(),
      };
    })
    .filter((student) => student.surname && student.name);
}

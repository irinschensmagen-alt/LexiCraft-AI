import type { SchoolClass } from '../domain/classroom/classroom.types';

const KEY = 'lexicraft:classes:v1';
const randomToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(18)), (value) =>
    value.toString(16).padStart(2, '0'),
  ).join('');
function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]') as SchoolClass[];
    let changed = false;
    const migrated = parsed.map((schoolClass) => ({ ...schoolClass, students: schoolClass.students.map((student) => { if (student.token) return student; changed = true; return { ...student, token: randomToken(), active: student.active ?? true }; }) }));
    if (changed) localStorage.setItem(KEY, JSON.stringify(migrated));
    return migrated;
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
export function getStudentClass(studentId: string) {
  return read().find((entry) => entry.students.some((student) => student.id === studentId)) ?? null;
}
export function getStudentByToken(token: string) {
  for (const schoolClass of read()) {
    const student = schoolClass.students.find((entry) => entry.token === token);
    if (student) return { student, schoolClass };
  }
  return null;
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
        token: randomToken(),
        active: true,
      };
    })
    .filter((student) => student.surname && student.name);
}

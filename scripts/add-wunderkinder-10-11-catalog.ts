import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const path = resolve('src/data/generated/wunderkinder-import-report.json');
const report = JSON.parse(await readFile(path, 'utf8')) as { grades: Array<Record<string, unknown>> };
const catalogs = [
  { grade: 10, file: 'wunderkinder_plus_10_arbeitsbuch.pdf', topics: ['Urlaub und Ferien', 'Schule und Schulleben', 'Meine Familie und ich', 'Bücherwelt', 'Wissenschaftlich-technischer Fortschritt', 'Klimawandel und seine Folgen', 'Deutschland: Damals und heute', 'Digitale Medien', 'Freizeit sinnvoll gestalten'] },
  { grade: 11, file: 'Wunderkinder plus Arbeitsbuch Klasse 11.pdf', topics: ['Kulturreisen', 'Internationale Projekte', 'Was ist Kunst?', 'Freundschaft und Liebe', 'Gesunde Lebensweise', 'Mode und Schönheit', 'Konsum und Geld', 'Berufswahl', 'Schlüsselkompetenzen für den Erfolg'] },
];
for (const entry of catalogs) {
  const value = { grade: entry.grade, filesProcessed: 1, topics: entry.topics.map((title) => ({ title, subtopics: [], items: 0, rejected: 0 })), rejectedRecords: 0 };
  report.grades = [...report.grades.filter((grade) => grade.grade !== entry.grade), value].sort((a, b) => Number(a.grade) - Number(b.grade));
}
await writeFile(path, JSON.stringify(report, null, 2));

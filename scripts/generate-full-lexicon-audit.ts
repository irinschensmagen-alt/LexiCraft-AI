import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

interface Item { id: string; grade: number; track?: string; source?: string; topic: string; topicId: string; subtopicIds?: string[]; german: string; translation: string | null; article: string | null; canonicalAnswer: string; sourceFile: string; sourcePage: number; sourceRawText?: string; extractionMethod?: string; needsReview?: boolean }
interface Topic { title: string; subtopics: string[]; items: number; rejected?: number }
interface GradeReport { grade: number; filesProcessed: number; discoveredFiles?: string[]; topics: Topic[]; rejectedRecords?: number }
interface ImportReport { grades: GradeReport[] }
const root = resolve(import.meta.dirname, '..');
const readJson = async <T>(path: string) => JSON.parse(await readFile(resolve(root, path), 'utf8')) as T;
const hItems = (await readJson<{ items: Item[] }>('src/data/generated/horizonte.generated.json')).items;
const wItems = (await readJson<{ items: Item[] }>('src/data/generated/wunderkinder.generated.json')).items;
const hReport = await readJson<ImportReport>('src/data/generated/horizonte-import-report.json');
const wReport = await readJson<ImportReport>('src/data/generated/wunderkinder-import-report.json');

function bucket(count: number) { return count === 0 ? '0' : count < 10 ? '1-9' : count < 20 ? '10-19' : count < 30 ? '20-29' : '30+'; }
function trackAudit(track: 'de_first_foreign' | 'de_second_foreign', source: 'wunderkinder' | 'horizonte', items: Item[], report: ImportReport) {
  const grades = report.grades.map((entry) => {
    const gradeItems = items.filter((item) => item.grade === entry.grade);
    const topics = entry.topics.filter((topic) => topic.title !== 'W\u00f6rterbuch').map((topic) => {
      const linked = gradeItems.filter((item) => item.topic === topic.title && !item.needsReview);
      return { title: topic.title, subtopics: topic.subtopics, lexicalItemCount: linked.length, verified: 0, parsed: linked.length, needsReview: gradeItems.filter((item) => item.topic === topic.title && item.needsReview).length, rejected: topic.rejected ?? 0, bucket: bucket(linked.length), samples: linked.slice(0, 15).map((item) => ({ german: item.german, translation: item.translation, article: item.article, sourceFile: item.sourceFile, sourcePage: item.sourcePage })) };
    });
    const unassigned = gradeItems.filter((item) => item.needsReview || item.topic === 'W\u00f6rterbuch');
    return { grade: entry.grade, filesProcessed: entry.filesProcessed, topics, topicCount: topics.length, subtopicCount: new Set(topics.flatMap((topic) => topic.subtopics)).size, lexicalItemCount: topics.reduce((sum, topic) => sum + topic.lexicalItemCount, 0), topicWithoutLexicon: topics.filter((topic) => topic.lexicalItemCount === 0).map((topic) => topic.title), needsReview: unassigned.length, rejected: entry.rejectedRecords ?? 0 };
  });
  const expectedPrefix = source === 'wunderkinder' ? 'wunderkinder-' : 'horizonte-';
  const misassignedLexicalItems = items.filter((item) => (item.track && item.track !== track) || (item.source && item.source !== source) || !item.topicId.startsWith(`${expectedPrefix}${item.grade}-`)).map((item) => ({ id: item.id, lexicalItem: item.german, currentTopic: item.topic, correctTopic: null, sourceFile: item.sourceFile, sourcePage: item.sourcePage, reason: 'Нарушена цепочка track/grade/source/topic', needsReview: true }));
  return { track, source, grades, topicWithoutLexicon: grades.flatMap((grade) => grade.topicWithoutLexicon.map((topic) => ({ grade: grade.grade, topic }))), misassignedLexicalItems };
}
const audit = { generatedAt: new Date().toISOString(), sourceOfTruth: ['data/lexicon-sources/Wunderkinder plus 2..11', 'data/lexicon-sources/horizonte 5..11'], firstForeign: trackAudit('de_first_foreign', 'wunderkinder', wItems, wReport), secondForeign: trackAudit('de_second_foreign', 'horizonte', hItems, hReport) };
await writeFile(resolve(root, 'data/generated/lexicon-full-audit.json'), JSON.stringify(audit, null, 2));

const lines: string[] = ['# Полный аудит лексической базы', '', `Сформирован: ${audit.generatedAt}`, ''];
for (const [heading, track] of [['1 ИЯ', audit.firstForeign], ['2 ИЯ', audit.secondForeign]] as const) {
  lines.push(`## ${heading}`, '', '| Класс | Тем | Подтем | Лексических единиц | Тем без лексики | needsReview | rejected |', '|---:|---:|---:|---:|---:|---:|---:|');
  for (const grade of track.grades) lines.push(`| ${grade.grade} | ${grade.topicCount} | ${grade.subtopicCount} | ${grade.lexicalItemCount} | ${grade.topicWithoutLexicon.length} | ${grade.needsReview} | ${grade.rejected} |`);
  for (const grade of track.grades) {
    lines.push('', `### ${grade.grade} класс`, '', `Темы: ${grade.topics.map((topic) => topic.title).join('; ')}`, '');
    for (const topic of grade.topics) {
      lines.push(`#### ${topic.title}`, '', `Количество: ${topic.lexicalItemCount}; parsed: ${topic.parsed}; needsReview: ${topic.needsReview}; rejected: ${topic.rejected}; диапазон: ${topic.bucket}.`);
      if (topic.samples.length) lines.push('', ...topic.samples.map((item, index) => `${index + 1}. ${item.article ? `${item.article} ` : ''}${item.german} — ${item.translation ?? 'перевод отсутствует'} (${item.sourceFile}, стр. ${item.sourcePage})`));
    }
  }
}
await writeFile(resolve(root, 'data/generated/lexicon-full-audit.md'), lines.join('\n'));
console.log('data/generated/lexicon-full-audit.json');
console.log('data/generated/lexicon-full-audit.md');

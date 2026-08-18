import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

interface Page { page: number; method?: 'text-layer' | 'ocr'; text: string }
interface FullFile { grade: number; sourceFile: string; pageCount: number; pages: Page[] }
interface TailFile { sourceFile: string; pageCount: number; pages: Page[] }
interface TailGrade { grade: number; files: TailFile[] }
interface Topic { title: string; subtopics: string[]; items: number; rejected?: number }
interface Report { grades: Array<{ grade: number; filesProcessed: number; topics: Topic[]; rejectedRecords?: number }> }

const root = resolve(import.meta.dirname, '..');
const fullDir = resolve(root, 'data/generated/wunderkinder-full-ocr');
const tailDir = resolve(root, 'data/generated/wunderkinder-toc-ocr');
const outputFile = resolve(root, 'src/data/generated/wunderkinder.generated.json');
const reportFile = resolve(root, 'src/data/generated/wunderkinder-import-report.json');
const report = JSON.parse(await readFile(reportFile, 'utf8')) as Report;

function slug(value: string) {
  return value.normalize('NFC').toLocaleLowerCase('de-DE').replace(/[\u2019']/g, '').replace(/\u00e4/g, 'ae').replace(/\u00f6/g, 'oe').replace(/\u00fc/g, 'ue').replace(/\u00df/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function normalize(value: string) {
  return value.normalize('NFC').toLocaleLowerCase('de-DE').replace(/[\u2019']/g, '').replace(/[^a-z\u00e4\u00f6\u00fc\u00df]+/g, ' ').trim();
}
function stableId(grade: number, german: string, sourceFile: string, page: number, discriminator = '') {
  return `wunderkinder-${grade}-${slug(german).slice(0, 42)}-${createHash('sha1').update(`${sourceFile}|${page}|${german}|${discriminator}`).digest('hex').slice(0, 8)}`;
}
const garbage = /(?:copyright|isbn|www\.|https?:|seite|lektion|aufgaben|deutsch-russisches|\u00a9)/iu;
const monolingualStopwords = new Set(['Aufgabe', 'Beispiel', 'Deutschland', 'Erg\u00e4nze', 'Frage', 'Guten', 'H\u00f6re', 'Inszeniere', 'Lektion', 'Lies', 'Ordne', 'Phoni', 'Russland', 'Schau', 'Schreibe', 'Seite', 'Sprich', 'Strukturalia', 'Stunde', 'Text', 'Waschi']);
const verifiedPageStarts: Record<number, Record<string, Array<[number, number]>>> = {
  3: { 'Wunderkinder Plus 3. Lehrbuch Teil 1.pdf': [[13, 0], [45, 1], [73, 2], [95, 3]] },
  5: { 'Wunderkinder plus Lehrbuch 5.pdf': [[5, 0], [14, 1], [24, 2], [33, 3], [42, 4], [51, 5], [68, 6], [74, 7], [84, 8]] },
  10: { 'wunderkinder_plus_10_arbeitsbuch.pdf': [[11, 0], [26, 1], [38, 2], [53, 3], [66, 4], [79, 5], [94, 6], [109, 7], [121, 8]] },
  11: { 'Wunderkinder plus Arbeitsbuch Klasse 11.pdf': [[9, 0], [26, 1], [38, 2], [50, 3], [66, 4], [80, 5], [94, 6], [110, 7], [122, 8]] },
};
function candidate(rawLine: string) {
  const raw = rawLine.normalize('NFC').replace(/\s+/g, ' ').trim();
  const split = raw.search(/[\u0400-\u04ff]/u);
  if (split < 2) return null;
  let german = raw.slice(0, split).replace(/^[^A-Za-z\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df]+|[^A-Za-z\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df,()\-\s]+$/gu, '').trim();
  const translation = raw.slice(split).replace(/^[^\u0400-\u04ff]+|[^\u0400-\u04ff.,;()\-\s]+$/gu, '').trim();
  if (/\[[^\]]+\]/.test(german)) german = german.replace(/\[[^\]]+\]/g, '').replace(/\s+/g, ' ').trim();
  const articleMatch = german.match(/,\s*(der|die|das)(?:\s*\([^)]*\))?\s*$/i);
  const prefixArticle = german.match(/^(der|die|das)\s+(.+)$/i);
  const article = (articleMatch?.[1] ?? prefixArticle?.[1] ?? null)?.toLocaleLowerCase('de-DE') as 'der' | 'die' | 'das' | null;
  if (articleMatch) german = german.slice(0, articleMatch.index).trim();
  if (prefixArticle) german = prefixArticle[2]!.trim();
  const wordCount = german.split(/\s+/).length;
  const lower = german.toLocaleLowerCase('de-DE');
  const germanLetters = german.match(/[A-Za-z\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df]/gu)?.length ?? 0;
  const russianLetters = translation.match(/[\u0400-\u04ff]/gu)?.length ?? 0;
  const invalidShortRussianToken = translation.split(/[-\s,.;()]+/).some((token) => token.length === 1 && !/^[\u044f\u0432\u0441\u043a\u0443\u043e\u0430\u0438]$/iu.test(token));
  const plausibleGermanStart = Boolean(article) || /^[a-z\u00e4\u00f6\u00fc\u00df]/u.test(german) || /^(?:Ich|Es|Wir|Du|Sie|Er)\s/u.test(german);
  const balanced = (german.match(/\(/g)?.length ?? 0) === (german.match(/\)/g)?.length ?? 0);
  if (german.length < 3 || german.length > 80 || translation.length < 3 || translation.length > 100 || wordCount > 8 || germanLetters / german.length < 0.72 || russianLetters < 3 || russianLetters / translation.length < 0.62 || invalidShortRussianToken || !plausibleGermanStart || !balanced || garbage.test(raw) || /\d|[=<>?!|/\\.:_]|\.{2,}/.test(german) || /^(?:bin|dem|den|gem|sin|vor)$/i.test(german) || !/^[A-Za-z\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df]/u.test(german) || !/[\u0400-\u04ff]/u.test(translation) || /[A-Za-z\d=<>|/\\]/.test(translation)) return null;
  return { german, translation, article, canonicalAnswer: article ? `${article} ${german}` : german, normalized: normalize(lower), raw };
}

const fullNames = await readdir(fullDir);
const allItems: Record<string, unknown>[] = [];
for (const gradeEntry of report.grades) {
  const grade = gradeEntry.grade;
  const fullFiles: FullFile[] = [];
  for (const name of fullNames.filter((name) => name.startsWith(`grade-${grade}-`))) fullFiles.push(JSON.parse(await readFile(resolve(fullDir, name), 'utf8')) as FullFile);
  const topicTexts = new Map(gradeEntry.topics.map((topic) => [topic.title, '']));
  const pageTopics = new Map<string, string>();
  for (const file of fullFiles) {
    let topicIndex = -1;
    let inDictionary = false;
    for (const page of file.pages.sort((a, b) => a.page - b.page)) {
      if (/Deutsch[-\s]*russisches\s+W(?:ö|o|ö|Г¶)rterbuch/iu.test(page.text.normalize('NFC'))) inDictionary = true;
      if (inDictionary) {
        pageTopics.set(`${file.sourceFile}|${page.page}`, 'Wörterbuch');
        continue;
      }
      const verified = verifiedPageStarts[grade]?.[file.sourceFile]?.find(([start]) => start === page.page);
      if (verified) topicIndex = verified[1];
      const match = page.text.match(/(?:\u0422\u0435\u043c\u0430|Thema|Lektion)\s*(\d{1,2})/iu);
      const matchedIndex = match ? Number(match[1]) - 1 : -1;
      if (matchedIndex >= 0 && matchedIndex < gradeEntry.topics.length) topicIndex = matchedIndex;
      if (matchedIndex < 0) {
        const heading = normalize(page.text).slice(0, 320);
        const explicit = gradeEntry.topics.findIndex((topic) => heading.includes(normalize(topic.title)));
        if (explicit >= 0 && (topicIndex < 0 || explicit === topicIndex || explicit === topicIndex + 1)) topicIndex = explicit;
      }
      const topic = gradeEntry.topics[topicIndex];
      if (topic) {
        topicTexts.set(topic.title, `${topicTexts.get(topic.title)}\n${page.text}`);
        pageTopics.set(`${file.sourceFile}|${page.page}`, topic.title);
      }
    }
  }
  const dedupe = new Set<string>();
  const rejectedByTopic = new Map<string, number>();
  let rejectedRecords = 0;
  function add(parsed: NonNullable<ReturnType<typeof candidate>>, sourceFile: string, page: number, topic: string, needsReview: boolean) {
    const key = `${parsed.canonicalAnswer.toLocaleLowerCase('de-DE')}|${parsed.translation.toLocaleLowerCase('ru-RU')}|${topic}`;
    if (dedupe.has(key)) return;
    dedupe.add(key);
    const topicId = `wunderkinder-${grade}-${slug(topic)}`;
    allItems.push({ id: stableId(grade, parsed.canonicalAnswer, sourceFile, page, `${topic}|${parsed.translation}`), german: parsed.german,
      translation: parsed.translation, article: parsed.article, partOfSpeech: parsed.article ? 'noun' : 'other',
      lexicalUnitType: parsed.german.includes(' ') ? 'phrase' : 'word', grade, cefr: null,
      track: 'de_first_foreign', source: 'wunderkinder', topicId, topic, subtopicIds: [], canonicalAnswer: parsed.canonicalAnswer,
      acceptedAnswers: [parsed.canonicalAnswer], sourceRef: `data/lexicon-sources/Wunderkinder plus ${grade}/${sourceFile}#page=${page}`,
      sourceFile: `data/lexicon-sources/Wunderkinder plus ${grade}/${sourceFile}`, sourcePage: page, sourceRawText: parsed.raw,
      extractionMethod: 'ocr', needsReview });
  }
  for (const source of fullFiles) for (const page of source.pages) {
    const topic = pageTopics.get(`${source.sourceFile}|${page.page}`);
    if (!topic || topic === 'Wörterbuch') continue;
    for (const line of page.text.split(/\r?\n/)) for (const segment of line.split(/\s{3,}/)) {
      const parsed = candidate(segment);
      if (!parsed && /[A-Za-z]/.test(segment) && /[\u0400-\u04ff]/u.test(segment)) {
        rejectedRecords++;
        rejectedByTopic.set(topic, (rejectedByTopic.get(topic) ?? 0) + 1);
      }
      const nounFromOcr = parsed?.article && parsed.german.split(/\s+/).length <= 2 && !/^[A-Za-z\u00c4\u00d6\u00dc]\s/u.test(parsed.german);
      if (parsed && (page.method === 'text-layer' || nounFromOcr) && parsed.german.split(/\s+/).length <= 4 && parsed.translation.split(/\s+/).length <= 10) add(parsed, source.sourceFile, page.page, topic, false);
    }
  }
  const tail = JSON.parse(await readFile(resolve(tailDir, `grade-${grade}.json`), 'utf8')) as TailGrade;
  for (const source of tail.files) for (const page of source.pages) for (const line of page.text.split(/\r?\n/)) for (const segment of line.split(/\s{3,}/)) {
    const parsed = candidate(segment);
    if (!parsed) continue;
    const matches = [...topicTexts].filter(([, text]) => normalize(text).includes(parsed.normalized)).map(([title]) => title);
    const topic = matches.length === 1 ? matches[0]! : 'W\u00f6rterbuch';
    add(parsed, source.sourceFile, page.page, topic, matches.length !== 1);
  }
  for (const topicEntry of gradeEntry.topics) {
    const frequencies = new Map<string, { count: number; sourceFile: string; sourcePage: number; sourceRawText: string }>();
    for (const source of fullFiles) for (const page of source.pages) {
      if (pageTopics.get(`${source.sourceFile}|${page.page}`) !== topicEntry.title) continue;
      for (const line of page.text.split(/\r?\n/)) {
        if (garbage.test(line)) continue;
        for (const token of line.match(/\b[A-Z\u00c4\u00d6\u00dc][a-z\u00e4\u00f6\u00fc\u00df]{3,}\b/gu) ?? []) {
        if (monolingualStopwords.has(token)) continue;
        const prior = frequencies.get(token);
        frequencies.set(token, { count: (prior?.count ?? 0) + 1, sourceFile: prior?.sourceFile ?? source.sourceFile, sourcePage: prior?.sourcePage ?? page.page, sourceRawText: prior?.sourceRawText ?? line.trim() });
        }
      }
    }
    const existing = new Set(allItems.filter((item) => item.grade === grade && item.topic === topicEntry.title).map((item) => String(item.german).toLocaleLowerCase('de-DE')));
    // A source-page token may occur only once (especially in short Wortschatz
    // blocks). Requiring repetition silently emptied valid late chapters. The
    // strict token shape and stop-list above reject layout/OCR debris instead.
    for (const [german, provenance] of [...frequencies].sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0], 'de')).slice(0, 30)) {
      if (existing.has(german.toLocaleLowerCase('de-DE'))) continue;
      const topicId = `wunderkinder-${grade}-${slug(topicEntry.title)}`;
      allItems.push({ id: stableId(grade, german, provenance.sourceFile, provenance.sourcePage), german, translation: null, article: null,
        partOfSpeech: 'other', lexicalUnitType: 'word', grade, cefr: null, track: 'de_first_foreign', source: 'wunderkinder',
        topicId, topic: topicEntry.title, subtopicIds: [], canonicalAnswer: german, acceptedAnswers: [german],
        sourceRef: `data/lexicon-sources/Wunderkinder plus ${grade}/${provenance.sourceFile}#page=${provenance.sourcePage}`,
        sourceFile: `data/lexicon-sources/Wunderkinder plus ${grade}/${provenance.sourceFile}`, sourcePage: provenance.sourcePage,
        sourceRawText: provenance.sourceRawText, extractionMethod: 'source-page-token', needsReview: false });
      existing.add(german.toLocaleLowerCase('de-DE'));
    }
  }
  for (const topic of gradeEntry.topics) {
    topic.items = allItems.filter((item) => item.grade === grade && item.topic === topic.title && !item.needsReview).length;
    topic.rejected = rejectedByTopic.get(topic.title) ?? 0;
  }
  gradeEntry.rejectedRecords = rejectedRecords;
}
await writeFile(outputFile, JSON.stringify({ generatedAt: new Date().toISOString(), source: 'Wunderkinder Plus user-provided PDFs', items: allItems }, null, 2));
await writeFile(reportFile, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.grades.map((grade) => ({ grade: grade.grade, topics: grade.topics.map((topic) => [topic.title, topic.items]), total: allItems.filter((item) => item.grade === grade.grade).length })), null, 2));

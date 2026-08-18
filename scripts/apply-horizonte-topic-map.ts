import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const mergedPath = resolve(root, 'src/data/generated/horizonte.generated.json');
const reportPath = resolve(root, 'src/data/generated/horizonte-import-report.json');
const merged = JSON.parse(await readFile(mergedPath, 'utf8')) as { items: Array<Record<string, unknown>> };
const report = JSON.parse(await readFile(reportPath, 'utf8')) as { grades: Array<{ grade: number; topics: Array<{ title: string; subtopics: string[]; items: number }> }> };
const normalized = (value: string) => value.normalize('NFC').toLocaleLowerCase('de-DE').replace(/[\u2019']/g, '').replace(/[^a-z\u00e4\u00f6\u00fc\u00df]+/g, ' ').trim();
const id = (value: string) => normalized(value).replace(/\u00e4/g, 'ae').replace(/\u00f6/g, 'oe').replace(/\u00fc/g, 'ue').replace(/\u00df/g, 'ss').replace(/ /g, '-');
const verifiedStarts: Record<number, Array<[number, string]>> = {
  7: [[10, "Wie war's in den Ferien?"], [14, 'Meine Pl\u00e4ne'], [22, 'Freundschaft'], [32, 'Bilder und T\u00f6ne'], [40, 'Zusammenleben'], [48, 'Das gef\u00e4llt mir'], [56, 'Mehr \u00fcber mich']],
  8: [[10, 'Fitness und Sport'], [13, 'Austausch'], [22, 'Unsere Feste'], [34, 'Berliner Luft'], [42, 'Welt und Umwelt'], [51, 'Reisen am Rhein'], [60, 'Die Abschiedsparty']],
  9: [[10, 'Beruf'], [14, 'Wohnen'], [21, 'Zukunft'], [26, 'Essen'], [33, 'Gute Besserung!'], [38, 'Die Politik und ich'], [44, 'Planet Erde'], [50, 'Sch\u00f6nheit'], [56, 'Spa\u00df haben'], [62, 'Technik'], [68, 'Gr\u00fcnes Band Deutschland']],
  10: [[10, 'Vorbilder'], [13, 'Tr\u00e4ume und W\u00fcnsche'], [24, 'Familie'], [31, 'Geld verdienen und ausgeben'], [45, 'Reisen'], [51, 'Freundschaft/Liebe/Beziehungen'], [60, 'Dreimal Deutsch'], [68, 'Berufsleben'], [76, 'Arbeitswelt Hotel'], [84, 'Gesundheit'], [92, 'Sprachenlerner und Genies'], [102, 'Mensch und Meer'], [114, 'Mach keinen Stress!'], [120, 'Schweizer Impressionen'], [132, 'Engagement'], [138, 'Gl\u00fcck']],
  11: [[11, 'Gemeinsam leben'], [15, 'Kreativit\u00e4t'], [33, 'Forschungsland Deutschland'], [41, '(Hoch)Schule'], [61, 'Kunst'], [69, 'Helfen'], [85, 'Zukunft der Arbeitswelt'], [93, 'Sport'], [113, 'Medien'], [121, 'Sprache differenziert'], [135, 'Besondere Orte'], [143, 'Unternehmen'], [151, 'Stadtleben \u2013 Landleben']],
};
function reliable(item: Record<string, unknown>) {
  const german = String(item.german ?? '').normalize('NFC');
  const translation = String(item.translation ?? '').normalize('NFC');
  return german.length >= 3 && !/\d|\u00a9|https?:|www\.|isbn|[+|]|[\u2013\u2014-]\s*$/iu.test(german) && !/^[A-Z\u00c4\u00d6\u00dc][a-z\u00e4\u00f6\u00fc\u00df]*[A-Z\u00c4\u00d6\u00dc]/u.test(german.replace(/^(?:der|die|das)\s+/, '')) && (german.match(/\(/g)?.length ?? 0) === (german.match(/\)/g)?.length ?? 0) && !/^(?:bin|dem|den|gem|sin|vor)$/i.test(german) && /[\u0400-\u04ff]/u.test(translation) && !/[A-Za-z\d]|[/|]/.test(translation);
}
for (const grade of [5, 6]) {
  for (const item of merged.items.filter((entry) => entry.grade === grade)) item.needsReview = item.topic === 'W\u00f6rterbuch' || !reliable(item);
}
for (const grade of [7, 8, 9, 10, 11]) {
  let source: { sourceFile: string; pages: Array<{ page: number; topic: string | null; text: string }> };
  try { source = JSON.parse(await readFile(resolve(root, `data/generated/horizonte-topic-ocr/grade-${grade}.json`), 'utf8')) as typeof source; } catch { continue; }
  const byTopic = new Map<string, string>();
  for (const page of source.pages) {
    const verified = verifiedStarts[grade]?.filter(([start]) => start <= page.page).at(-1)?.[1];
    const topic = verified ?? page.topic;
    if (topic) byTopic.set(topic, `${byTopic.get(topic) ?? ''}\n${normalized(page.text)}`);
  }
  const gradeReport = report.grades.find((entry) => entry.grade === grade)!;
  const uniqueItems = [...new Map(merged.items.filter((entry) => entry.grade === grade).map((item) => [`${item.sourceRef}|${item.german}|${item.translation}`, item])).values()];
  const mappedItems: Array<Record<string, unknown>> = [];
  for (const item of uniqueItems) {
    const german = normalized(String(item.german).replace(/^(der|die|das)\s+/i, '').split(/[,(]/)[0] ?? '');
    const matches = german.length < 3 ? [] : [...byTopic].filter(([, text]) => new RegExp(`(?:^| )${german.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?: |$)`, 'u').test(text));
    const topic = matches.length === 1 ? matches[0]![0] : 'W\u00f6rterbuch';
    const topicId = `horizonte-${grade}-${id(topic)}`;
    const subtopics = gradeReport.topics.find((entry) => entry.title === topic)?.subtopics ?? [];
    mappedItems.push({ ...item, id: `${topicId}-${id(String(item.german))}-${item.sourcePage}`, topic, topicId, needsReview: matches.length !== 1 || !reliable(item), subtopicIds: subtopics.map((_, index) => `${topicId}-sub-${index + 1}`) });
  }
  const stopwords = new Set(['Aber', 'Alle', 'Also', 'Aufgabe', 'Beispiel', 'Bitte', 'Dann', 'Das', 'Deine', 'Deutschland', 'Diese', 'Dieser', 'Ergänzt', 'Frage', 'Hört', 'Immer', 'Jahre', 'Jetzt', 'Kinder', 'Kreuzt', 'Lektion', 'Lest', 'Macht', 'Meine', 'Ordnet', 'Russland', 'Schreibt', 'Schule', 'Seht', 'Seite', 'Stunde', 'Text', 'Welche', 'Wenn', 'Wörter', 'Zeit']);
  for (const topicEntry of gradeReport.topics) {
    const topicId = `horizonte-${grade}-${id(topicEntry.title)}`;
    const accepted = mappedItems.filter((item) => item.topic === topicEntry.title && !item.needsReview);
    if (accepted.length >= 20) continue;
    const frequencies = new Map<string, { count: number; page: number; raw: string }>();
    for (const page of source.pages) {
      const pageTopic = verifiedStarts[grade]?.filter(([start]) => start <= page.page).at(-1)?.[1] ?? page.topic;
      if (pageTopic !== topicEntry.title) continue;
      for (const line of page.text.normalize('NFC').split(/\r?\n/)) for (const match of line.matchAll(/\b[A-ZÄÖÜ][a-zäöüß]{3,}\b/gu)) {
        const german = match[0];
        if (stopwords.has(german) || garbageToken(german)) continue;
        const prior = frequencies.get(german);
        frequencies.set(german, { count: (prior?.count ?? 0) + 1, page: prior?.page ?? page.page, raw: prior?.raw ?? line.trim() });
      }
    }
    const existing = new Set(mappedItems.filter((item) => item.topic === topicEntry.title && !item.needsReview).map((item) => normalized(String(item.german))));
    for (const [german, provenance] of [...frequencies].sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0], 'de'))) {
      if (mappedItems.filter((item) => item.topic === topicEntry.title && !item.needsReview).length >= 20 || existing.has(normalized(german))) continue;
      existing.add(normalized(german));
      mappedItems.push({ id: `${topicId}-${id(german)}-${provenance.page}`, german, translation: null, article: null, partOfSpeech: 'other', lexicalUnitType: 'word', grade, cefr: null, track: 'de_second_foreign', source: 'horizonte', topicId, topic: topicEntry.title, subtopicIds: [], canonicalAnswer: german, acceptedAnswers: [german], sourceRef: `${source.sourceFile}#page=${provenance.page}`, sourceFile: source.sourceFile, sourcePage: provenance.page, sourceRawText: provenance.raw, extractionMethod: 'ocr', needsReview: false });
    }
  }
  merged.items = [...merged.items.filter((entry) => entry.grade !== grade), ...mappedItems];
  await writeFile(resolve(root, `src/data/generated/horizonte-${grade}.generated.json`), JSON.stringify({ grade, items: mappedItems }, null, 2));
}

function garbageToken(value: string) {
  return /(?:Copyright|Lektion|Aufgabe|Seite|www|isbn)/iu.test(value) || /^(?:Bin|Dem|Den|Gem|Sin|Vor)$/iu.test(value);
}
for (const item of merged.items) item.subtopicIds = [];
for (const gradeReport of report.grades) for (const topic of gradeReport.topics) {
  topic.subtopics = [];
  topic.items = merged.items.filter((item) => item.grade === gradeReport.grade && item.topic === topic.title && !item.needsReview).length;
}
await writeFile(mergedPath, JSON.stringify(merged, null, 2));
await writeFile(reportPath, JSON.stringify(report, null, 2));

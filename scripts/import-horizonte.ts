import { createCanvas } from '@napi-rs/canvas';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  getDocument,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker, type Worker } from 'tesseract.js';
import {
  normalizeForId,
  normalizeWhitespace,
} from '../src/services/lexicon-import/normalization';

interface HorizonteTopic {
  id: string;
  title: string;
  subtopics: string[];
  grade: number;
  sourceFile: string;
  sourcePage: number;
}
interface HorizonteItem {
  id: string;
  german: string;
  translation: string | null;
  article: 'der' | 'die' | 'das' | null;
  partOfSpeech: 'noun' | 'verb' | 'adjective' | 'adverb' | 'other';
  lexicalUnitType: 'word' | 'phrase';
  grade: number;
  cefr: null;
  topicId: string;
  topic: string;
  subtopicIds: string[];
  canonicalAnswer: string;
  acceptedAnswers: string[];
  sourceRef: string;
  sourceFile: string;
  sourcePage: number;
  extractionMethod: 'text-layer' | 'ocr';
  track: 'de_second_foreign';
  source: 'horizonte';
  sourceRawText: string;
  needsReview: boolean;
}
interface GradeReport {
  grade: number;
  folder: string;
  discoveredFiles: string[];
  filesProcessed: number;
  contentSources: string[];
  topics: Array<{ title: string; subtopics: string[]; items: number }>;
  rejectedRecords: number;
  warnings: string[];
}

const ROOT = resolve(import.meta.dirname, '..');
const pdfAssets = pathToFileURL(
  resolve(ROOT, 'node_modules/pdfjs-dist') + '/',
).href;
const TOPICS: Record<number, string[]> = {
  5: [
    'Kennenlernen',
    'Meine Klasse',
    'Tiere',
    'Mein Schultag',
    'Hobbys',
    'Meine Familie',
    'Was kostet das?',
  ],
  6: [
    'Mein Zuhause',
    'Das schmeckt gut',
    'Meine Freizeit',
    'Das sieht gut aus',
    'Partys',
    'Meine Stadt',
    'Ferien',
  ],
  7: [
    "Wie war's in den Ferien?",
    'Meine Pläne',
    'Freundschaft',
    'Bilder und Töne',
    'Zusammenleben',
    'Das gefällt mir',
    'Mehr über mich',
  ],
  8: [
    'Fitness und Sport',
    'Austausch',
    'Unsere Feste',
    'Berliner Luft',
    'Welt und Umwelt',
    'Reisen am Rhein',
    'Die Abschiedsparty',
  ],
  9: [
    'Beruf',
    'Wohnen',
    'Zukunft',
    'Essen',
    'Gute Besserung!',
    'Die Politik und ich',
    'Planet Erde',
    'Schönheit',
    'Spaß haben',
    'Technik',
    'Grünes Band Deutschland',
  ],
  10: [
    'Vorbilder',
    'Träume und Wünsche',
    'Familie',
    'Geld verdienen und ausgeben',
    'Reisen',
    'Freundschaft/Liebe/Beziehungen',
    'Dreimal Deutsch',
    'Berufsleben',
    'Arbeitswelt Hotel',
    'Gesundheit',
    'Sprachenlerner und Genies',
    'Mensch und Meer',
    'Mach keinen Stress!',
    'Schweizer Impressionen',
    'Engagement',
    'Glück',
  ],
  11: [
    'Gemeinsam leben',
    'Kreativität',
    'Forschungsland Deutschland',
    '(Hoch)Schule',
    'Kunst',
    'Helfen',
    'Zukunft der Arbeitswelt',
    'Sport',
    'Medien',
    'Sprache differenziert',
    'Besondere Orte',
    'Unternehmen',
    'Stadtleben – Landleben',
  ],
};
const SUBTOPICS: Record<number, Record<string, string[]>> = {
  5: {
    Kennenlernen: [
      'Begrüßen und vorstellen',
      'Wohnort und Herkunft',
      'Buchstabieren',
    ],
    'Meine Klasse': [
      'Zahlen und Telefonnummern',
      'Personen und Gegenstände',
      'Vorlieben',
    ],
    Tiere: ['Haustiere', 'Farben', 'Tierbeschreibung'],
    'Mein Schultag': ['Uhrzeit und Wochentage', 'Tagesablauf', 'Schule'],
    Hobbys: ['Freizeitaktivitäten', 'Treffen vereinbaren', 'Fähigkeiten'],
    'Meine Familie': ['Familienmitglieder', 'Berufe', 'Bildbeschreibung'],
    'Was kostet das?': ['Preise', 'Einkaufen', 'Vorlieben'],
  },
  6: {
    'Mein Zuhause': ['Gefühle', 'Mein Zimmer', 'Tätigkeiten zu Hause'],
    'Das schmeckt gut': ['Mahlzeiten', 'Spezialitäten', 'Am Imbiss'],
    'Meine Freizeit': [
      'Freizeitaktivitäten',
      'Noten und Ferien',
      'Freizeit planen',
    ],
    'Das sieht gut aus': [
      'Körper',
      'Kleidung und Mode',
      'Personenbeschreibung',
    ],
    Partys: ['Einladung', 'Glückwünsche', 'Partyplanung'],
    'Meine Stadt': ['Stadt', 'Schulweg', 'Wegbeschreibung'],
    Ferien: ['Reiseplanung', 'Ferienpläne', 'Ferienpostkarte'],
  },
  7: {
    "Wie war's in den Ferien?": ['Ferienerlebnisse', 'Wetter', 'Vergangenheit'],
    'Meine Pläne': ['Hoffnungen und Wünsche', 'Berufe', 'Pläne'],
    Freundschaft: ['Eigenschaften', 'Hilfe', 'Komplimente'],
    'Bilder und Töne': [
      'Elektronische Medien',
      'Erlaubnis und Verbot',
      'Anweisungen',
    ],
    Zusammenleben: ['Gefühle', 'Schule', 'Regeln und Kompromisse'],
    'Das gefällt mir': [
      'Mode und Design',
      'Kleidung kaufen',
      'Personenbeschreibung',
    ],
    'Mehr über mich': ['Personenbeschreibung', 'Datum', 'Schulzeit'],
  },
};

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}
function choose(files: string[], kind: 'book' | 'workbook') {
  const pdfs = files.filter((file) => extname(file).toLowerCase() === '.pdf');
  const pattern =
    kind === 'book' ? /(lehrbuch|\bLB\b)/i : /(arbeitsbuch|übungsbuch)/i;
  return pdfs.find(
    (file) => pattern.test(basename(file)) && !/audio/i.test(file),
  );
}
async function openPdf(path: string) {
  return getDocument({
    data: new Uint8Array(await readFile(path)),
    wasmUrl: pdfAssets + 'wasm/',
    standardFontDataUrl: pdfAssets + 'standard_fonts/',
  }).promise;
}
async function pageText(page: PDFPageProxy) {
  const content = await page.getTextContent();
  const rows = new Map<number, Array<{ x: number; s: string }>>();
  for (const item of content.items) {
    if (!('str' in item)) continue;
    const y = Math.round(item.transform[5]);
    const row = rows.get(y) ?? [];
    row.push({ x: item.transform[4], s: item.str });
    rows.set(y, row);
  }
  return [...rows.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([, row]) =>
      row
        .sort((a, b) => a.x - b.x)
        .map((part) => part.s)
        .join(' '),
    )
    .join('\n');
}
async function ocrPage(page: PDFPageProxy, worker: Worker, scale = 1.55) {
  const landscape = page.view[2]! > page.view[3]!;
  const viewport = page.getViewport({
    scale,
    rotation: landscape ? 90 : page.rotate,
  });
  const canvas = createCanvas(viewport.width, viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport })
    .promise;
  const columnWidth = Math.floor(viewport.width / 2);
  const columns: string[] = [];
  for (let column = 0; column < 2; column++) {
    const crop = createCanvas(columnWidth, viewport.height);
    crop.getContext('2d').drawImage(canvas, -column * columnWidth, 0);
    columns.push((await worker.recognize(crop.toBuffer('image/jpeg', 88))).data.text);
  }
  return columns.join('\n');
}
function canonical(raw: string) {
  let value = normalizeWhitespace(
    raw
      .replace(/[•·]/g, '')
      .replace(/\s+\d+\s*[/|]\s*\d+.*$/, '')
      .replace(/\s+(KP|КР|СР)\s*[/|]\s*\d+.*$/i, ''),
  );
  const article = /^(.+?),\s*(der|die|das)(?:,|\s|$)/i.exec(value);
  if (article) value = `${article[2]!.toLowerCase()} ${article[1]!.trim()}`;
  else value = value.split(',')[0]?.split(/\s{2,}/)[0] ?? value;
  return normalizeWhitespace(
    value
      .replace(/\[[^\]]+\]/g, '')
      .replace(/,\s*(?:-|–|—|¨|nur|[A-ZÄÖÜ][a-zäöüß]*,).*/, '')
      .replace(/^[^A-Za-zÄÖÜäöüß(]+/, ''),
  );
}
function parseLine(
  line: string,
  grade: number,
  topic: HorizonteTopic,
  sourceFile: string,
  page: number,
  method: HorizonteItem['extractionMethod'],
) {
  const clean = normalizeWhitespace(line);
  const cyr = clean.search(/[А-Яа-яЁё]/);
  if (cyr < 2) return null;
  const germanRaw = clean
    .slice(0, cyr)
    .replace(/\s+\d+\s*[/|]\s*\d+\s*$/, '')
    .trim();
  const translation = normalizeWhitespace(clean.slice(cyr));
  const german = canonical(germanRaw);
  const letters = german.match(/[A-Za-zÄÖÜäöüß]/g)?.length ?? 0;
  const balanced =
    (german.match(/\(/g)?.length ?? 0) === (german.match(/\)/g)?.length ?? 0);
  if (
    german.length < 3 ||
    german.length > 90 ||
    translation.length < 2 ||
    letters / german.length < 0.55 ||
    !balanced ||
    /[А-Яа-яЁё©]/.test(german) ||
    /(?:https?:|www\.|isbn|copyright|seite|lektion|stunde)/i.test(german) ||
    /^(?:bin|dem|den|der|die|das|ein|eine|einen|einem|einer|gem|sin|von|vor)$/i.test(german) ||
    /^\d+$/.test(german) ||
    /^(Seite|Wörterbuch|Deine Wörter|Das lern)/i.test(german) ||
    /[.!?]$/.test(german)
  )
    return null;
  const leading = /^(der|die|das)\s/.exec(german)?.[1] as
    'der' | 'die' | 'das' | undefined;
  const trailing = /,\s*(der|die|das)(?:,|\s|$)/i
    .exec(germanRaw)?.[1]
    ?.toLowerCase() as 'der' | 'die' | 'das' | undefined;
  const article = leading ?? trailing ?? null;
  const first = german.replace(/^(der|die|das)\s/, '').split(' ')[0] ?? '';
  const partOfSpeech = article
    ? 'noun'
    : /(en|ern|eln)$/.test(first)
      ? 'verb'
      : /(lich|ig|isch|bar|los)$/.test(first)
        ? 'adjective'
        : 'other';
  return {
    id: `horizonte-${grade}-${normalizeForId(topic.title)}-${normalizeForId(german)}`,
    german,
    translation,
    article,
    partOfSpeech,
    lexicalUnitType: german.includes(' ') ? 'phrase' : 'word',
    grade,
    cefr: null,
    topicId: topic.id,
    topic: topic.title,
    subtopicIds: topic.subtopics.map(
      (_, index) => `${topic.id}-sub-${index + 1}`,
    ),
    canonicalAnswer: german,
    acceptedAnswers: [german],
    sourceRef: `${relative(ROOT, sourceFile)}#page=${page}`,
    sourceFile: relative(ROOT, sourceFile),
    sourcePage: page,
    extractionMethod: method,
    track: 'de_second_foreign',
    source: 'horizonte',
    sourceRawText: clean,
    needsReview: method === 'ocr' || /[A-Za-z]/.test(translation),
  } satisfies HorizonteItem;
}
function topicObjects(grade: number, sourceFile: string) {
  return [...TOPICS[grade]!, 'Wörterbuch'].map((title) => ({
    id: `horizonte-${grade}-${normalizeForId(title)}`,
    title,
    subtopics: SUBTOPICS[grade]?.[title] ?? [],
    grade,
    sourceFile: relative(ROOT, sourceFile),
    sourcePage: 0,
  }));
}
function topicFromReference(line: string, topics: HorizonteTopic[]) {
  const match = line.match(/(?:^|\s)(\d{1,2})\s*[/|]\s*\d+/);
  return match ? (topics[Number(match[1]) - 1] ?? null) : null;
}
async function importDictionary(
  grade: number,
  pdf: PDFDocumentProxy,
  file: string,
  worker: Worker,
  topics: HorizonteTopic[],
) {
  const items: HorizonteItem[] = [];
  let rejected = 0;
  const pagesByGrade: Record<number, number> = {
    5: 7,
    6: 7,
    7: 16,
    8: 18,
    9: 9,
    10: 12,
    11: 16,
  };
  const start = Math.max(1, pdf.numPages - (pagesByGrade[grade] ?? 10));
  for (let pageNumber = start; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    let text = await pageText(page);
    let method: HorizonteItem['extractionMethod'] = 'text-layer';
    if (text.trim().length < 100 || [6, 9, 11].includes(grade)) {
      text = await ocrPage(page, worker);
      method = 'ocr';
    }
    for (const line of text.split(/\r?\n/)) {
      const topic = topicFromReference(line, topics) ?? topics.at(-1)!;
      const parsed = parseLine(line, grade, topic, file, pageNumber, method);
      if (parsed) items.push(parsed);
      else if (/[А-Яа-яЁё]/.test(line)) rejected++;
    }
  }
  return { items, rejected };
}
async function importGrade(
  grade: number,
): Promise<{ items: HorizonteItem[]; report: GradeReport }> {
  const folder = resolve(ROOT, `data/lexicon-sources/horizonte ${grade}`),
    files = await walk(folder),
    book = choose(files, 'book');
  if (!book) throw new Error(`Не найден Lehrbuch для ${grade} класса`);
  const topics = topicObjects(grade, book),
    worker = await createWorker(['deu', 'rus']);
  let result: { items: HorizonteItem[]; rejected: number };
  try {
    const pdf = await openPdf(book);
    result = await importDictionary(grade, pdf, book, worker, topics);
  } finally {
    await worker.terminate();
  }
  const unique = new Map(
    result.items.map((item) => [
      `${item.topicId}:${item.german.toLocaleLowerCase('de-DE')}`,
      item,
    ]),
  );
  const items = [...unique.values()];
  return {
    items,
    report: {
      grade,
      folder: relative(ROOT, folder),
      discoveredFiles: files.map((file) => relative(ROOT, file)),
      filesProcessed: files.length,
      contentSources: [relative(ROOT, book)],
      topics: topics.map((topic) => ({
        title: topic.title,
        subtopics: topic.subtopics,
        items: items.filter((item) => item.topicId === topic.id).length,
      })),
      rejectedRecords: result.rejected,
      warnings: [
        ...(grade <= 6
          ? [
              'Лексика связана с главой по ссылке глава/страница в словаре учебника.',
            ]
          : [
              'Алфавитный словарь не содержит надёжной постатейной привязки к главам; записи сохранены в теме Wörterbuch без выдуманной классификации.',
            ]),
        ...(items.length
          ? []
          : ['Автоматически разбираемых двуязычных записей не найдено.']),
      ],
    },
  };
}
async function pooled<T, R>(
  values: T[],
  limit: number,
  job: (value: T) => Promise<R>,
) {
  const output: R[] = [];
  let index = 0;
  async function runner() {
    while (index < values.length) {
      const position = index++;
      output[position] = await job(values[position]!);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, values.length) }, runner),
  );
  return output;
}
const requested = process.argv
  .slice(2)
  .map(Number)
  .filter((grade) => grade >= 5 && grade <= 11);
const results = await pooled(
  requested.length ? requested : [5, 6, 7, 8, 9, 10, 11],
  4,
  async (grade) => {
    console.log(`Импорт Горизонты ${grade} начат`);
    const result = await importGrade(grade);
    console.log(`Горизонты ${grade}: ${result.items.length} единиц`);
    return result;
  },
);
const items = results.flatMap((result) => result.items);
const outDir = resolve(ROOT, 'src/data/generated');
await mkdir(outDir, { recursive: true });
const suffix = requested.length === 1 ? `-${requested[0]}` : '';
await writeFile(
  join(outDir, `horizonte${suffix}.generated.json`),
  JSON.stringify(
    { schemaVersion: 1, generatedAt: new Date().toISOString(), items },
    null,
    2,
  ) + '\n',
);
await writeFile(
  join(outDir, `horizonte${suffix}-import-report.json`),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      totalItems: items.length,
      grades: results.map((result) => result.report),
    },
    null,
    2,
  ) + '\n',
);
console.log(
  JSON.stringify(
    results.map(({ report, items }) => ({
      grade: report.grade,
      files: report.filesProcessed,
      topics: report.topics.length,
      subtopics: report.topics.reduce(
        (sum, topic) => sum + topic.subtopics.length,
        0,
      ),
      items: items.length,
      rejected: report.rejectedRecords,
    })),
    null,
    2,
  ),
);

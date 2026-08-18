import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  createStructuredItem,
  deduplicateLexicon,
  normalizeWhitespace,
} from '../src/services/lexicon-import/normalization';
import {
  parseDelimitedText,
  parseJson,
  parsePlainList,
  parseWorkbook,
} from '../src/services/lexicon-import/parsers';
import type {
  ImportedLexiconSource,
  ImportReport,
  StructuredLexicalItem,
} from '../src/services/lexicon-import/types';

const ROOT = resolve(import.meta.dirname, '..');
const SOURCES = [
  { file: 'A1_SD1_Wortliste_02.pdf', sourceId: 'goethe-a1', cefr: 'A1' },
  {
    file: 'Goethe-Zertifikat_A2_Wortliste.pdf',
    sourceId: 'goethe-a2',
    cefr: 'A2',
  },
  {
    file: 'Goethe-Zertifikat_B1_Wortliste.pdf',
    sourceId: 'goethe-b1',
    cefr: 'B1',
  },
] as const;

const exclusions =
  /^(goethe|zertifikat|wortliste|deutsch|seite|page|©|www\.|tel\.|fax|isbn|stand:|inhalt|vorwort|themen|wortgruppenliste|alphabetischer|start deutsch|literatur|inventare|sprache|hat\b|ist\b|sind\b|wurde\b|pl\.|sg\.)/i;
const grammar = /^[A-ZÄÖÜ]{2,}$|[.!?]$/;
function headwordFromLine(line: string): string | null {
  const value = normalizeWhitespace(line.replace(/^\d+\s*/, ''));
  if (
    !value ||
    value.length < 2 ||
    value.length > 90 ||
    exclusions.test(value) ||
    grammar.test(value)
  )
    return null;
  const match = value.match(
    /^(?:(?:der|die|das)\s+)?(?:(?:\(sich\)|sich)\s+)?[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß0-9'’()/-]{0,45}?(?=,|\s{2,}|\s[-–]\s|\s*\((?:Sg\.|Pl\.)\)|$)/,
  );
  if (!match) return null;
  const result = normalizeWhitespace(match[0]!);
  if (
    result.split(' ').length > 5 ||
    /^(ich|du|er|sie|wir|ihr|man|mein|dein)\b/i.test(result)
  )
    return null;
  return result;
}
async function extractPdf(
  filePath: string,
  sourceId: ImportedLexiconSource,
  cefr: StructuredLexicalItem['cefr'],
) {
  const bytes = new Uint8Array(await readFile(filePath));
  const pdf = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  const lines: string[] = [];
  const columns =
    sourceId === 'goethe-a1'
      ? [[138, 232]]
      : sourceId === 'goethe-a2'
        ? [
            [30, 100],
            [300, 370],
          ]
        : [
            [30, 125],
            [300, 400],
          ];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    for (const [from, to] of columns) {
      const grouped = new Map<number, Array<{ x: number; text: string }>>();
      for (const raw of content.items) {
        if (!('str' in raw)) continue;
        const x = raw.transform[4];
        if (x < from || x > to) continue;
        const y = Math.round(raw.transform[5]);
        const bucket = grouped.get(y) ?? [];
        bucket.push({ x, text: raw.str });
        grouped.set(y, bucket);
      }
      for (const row of grouped.values())
        lines.push(
          row
            .sort((a, b) => a.x - b.x)
            .map((part) => part.text)
            .join(''),
        );
    }
  }
  const extracted = lines
    .map(headwordFromLine)
    .filter((word): word is string => Boolean(word));
  if (!extracted.length)
    throw new Error(
      `${basename(filePath)} не содержит доступного текстового слоя. OCR не выполнялся.`,
    );
  const rawItems = extracted.map((german) =>
    createStructuredItem({
      sourceId,
      sourceFile: basename(filePath),
      german,
      russian: null,
      theme: null,
      subtheme: null,
      grade: null,
      cefr,
      partOfSpeech: null,
      article:
        (/^(der|die|das) /.exec(german)?.[1] as
          'der' | 'die' | 'das' | undefined) ?? null,
      example: null,
      acceptedAnswers: [],
    }),
  );
  const deduped = deduplicateLexicon(rawItems);
  return {
    items: deduped.items,
    report: {
      sourceFile: basename(filePath),
      sourceId,
      extractedRows: rawItems.length,
      acceptedRows: deduped.items.length,
      duplicatesRemoved: deduped.duplicatesRemoved,
      rejectedRows: lines.length - extracted.length,
      warnings: [
        'Переводы, темы и грамматические признаки не добавлялись: их нет в извлечённом источнике.',
      ],
    } satisfies ImportReport,
  };
}
async function importFile(filePath: string, sourceId: ImportedLexiconSource) {
  const extension = extname(filePath).toLowerCase();
  const buffer = await readFile(filePath);
  if (extension === '.pdf')
    throw new Error('Для PDF укажите официальный источник с уровнем CEFR.');
  if (extension === '.xlsx' || extension === '.xls')
    return parseWorkbook(
      buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ),
      sourceId,
      basename(filePath),
    );
  const text = buffer.toString('utf8');
  if (extension === '.json')
    return parseJson(text, sourceId, basename(filePath));
  if (extension === '.csv' || extension === '.tsv')
    return parseDelimitedText(text, sourceId, basename(filePath));
  return parsePlainList(text, sourceId, basename(filePath));
}
async function main() {
  const args = process.argv.slice(2);
  let results;
  if (args.length)
    results = await Promise.all(
      args.map((path) => importFile(resolve(path), 'user')),
    );
  else
    results = await Promise.all(
      SOURCES.map((source) =>
        extractPdf(
          join(ROOT, 'data', 'lexicon-sources', source.file),
          source.sourceId,
          source.cefr,
        ),
      ),
    );
  const all = deduplicateLexicon(results.flatMap((result) => result.items));
  const outputDir = join(ROOT, 'src', 'data', 'generated');
  await mkdir(outputDir, { recursive: true });
  await writeFile(
    join(outputDir, 'lexicon.generated.json'),
    JSON.stringify(
      {
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),
        items: all.items,
      },
      null,
      2,
    ) + '\n',
  );
  await writeFile(
    join(outputDir, 'lexicon-import-report.json'),
    JSON.stringify(
      {
        reports: results.map((result) => result.report),
        totalItems: all.items.length,
        crossSourceDuplicatesRemoved: all.duplicatesRemoved,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(
    JSON.stringify(
      {
        items: all.items.length,
        reports: results.map((result) => result.report),
      },
      null,
      2,
    ),
  );
}
await main();

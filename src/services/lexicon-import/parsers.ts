import * as XLSX from 'xlsx';
import {
  createStructuredItem,
  deduplicateLexicon,
  normalizeWhitespace,
} from './normalization';
import type {
  ImportedLexiconSource,
  ImportReport,
  StructuredLexicalItem,
} from './types';

type Row = Record<string, unknown>;
const germanKeys = ['german', 'deutsch', 'wort', 'word', 'немецкий'];
const key = (row: Row, names: string[]) => {
  const found = Object.keys(row).find((candidate) =>
    names.includes(candidate.toLocaleLowerCase('de')),
  );
  return found ? normalizeWhitespace(String(row[found] ?? '')) : '';
};
const nullable = (value: string) => value || null;
export function rowsToLexicon(
  rows: Row[],
  sourceId: ImportedLexiconSource,
  sourceFile: string,
  cefr: StructuredLexicalItem['cefr'] = null,
) {
  let rejectedRows = 0;
  const parsed = rows.flatMap((row) => {
    const german = key(row, germanKeys);
    if (!german) {
      rejectedRows++;
      return [];
    }
    const article = key(row, ['artikel', 'article']);
    return [
      createStructuredItem({
        sourceId,
        sourceFile,
        german,
        russian: nullable(
          key(row, ['russian', 'русский', 'перевод', 'translation']),
        ),
        theme: nullable(key(row, ['thema', 'theme', 'тема'])),
        subtheme: nullable(key(row, ['unterthema', 'subtheme', 'подтема'])),
        grade: Number(key(row, ['klasse', 'grade', 'класс'])) || null,
        cefr:
          (key(row, [
            'cefr',
            'level',
            'уровень',
          ]) as StructuredLexicalItem['cefr']) || cefr,
        partOfSpeech: nullable(
          key(row, ['wortart', 'partofspeech', 'часть речи']),
        ),
        article:
          article === 'der' || article === 'die' || article === 'das'
            ? article
            : null,
        example: nullable(key(row, ['beispiel', 'example', 'пример'])),
        acceptedAnswers: key(row, [
          'acceptedanswers',
          'accepted answers',
          'варианты',
        ])
          .split(/[;|]/)
          .map(normalizeWhitespace)
          .filter(Boolean),
      }),
    ];
  });
  const deduped = deduplicateLexicon(parsed);
  return {
    items: deduped.items,
    report: {
      sourceFile,
      sourceId,
      extractedRows: rows.length,
      acceptedRows: deduped.items.length,
      duplicatesRemoved: deduped.duplicatesRemoved,
      rejectedRows,
      warnings: [],
    } satisfies ImportReport,
  };
}
export function parseDelimitedText(
  text: string,
  sourceId: ImportedLexiconSource,
  sourceFile: string,
) {
  const clean = text.replace(/^\uFEFF/, '');
  const lines = clean.split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return rowsToLexicon([], sourceId, sourceFile);
  const delimiter = lines[0]!.includes('\t')
    ? '\t'
    : lines[0]!.includes(';')
      ? ';'
      : ',';
  const headers = lines[0]!.split(delimiter).map(normalizeWhitespace);
  const rows = lines
    .slice(1)
    .map((line) =>
      Object.fromEntries(
        line
          .split(delimiter)
          .map((value, index) => [headers[index] ?? `column${index}`, value]),
      ),
    );
  return rowsToLexicon(rows, sourceId, sourceFile);
}
export function parsePlainList(
  text: string,
  sourceId: ImportedLexiconSource,
  sourceFile: string,
) {
  const rows = text
    .split(/\r?\n/)
    .map(normalizeWhitespace)
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [rawGerman = '', russian] = line.split(
        /\t|\s+(?:—|–|-)\s+|\s*(?:[;|=])\s*/,
        2,
      );
      const articleMatch = /^(der|die|das)\s+(.+)$/i.exec(rawGerman.trim());
      return {
        german: articleMatch?.[2] ?? rawGerman,
        article: articleMatch?.[1]?.toLocaleLowerCase('de-DE') ?? '',
        russian: russian ?? '',
      };
    });
  return rowsToLexicon(rows, sourceId, sourceFile);
}
export function parseJson(
  text: string,
  sourceId: ImportedLexiconSource,
  sourceFile: string,
) {
  const value: unknown = JSON.parse(text);
  if (!Array.isArray(value))
    throw new Error('JSON должен содержать массив лексических записей.');
  return rowsToLexicon(value as Row[], sourceId, sourceFile);
}
export function parseWorkbook(
  data: ArrayBuffer,
  sourceId: ImportedLexiconSource,
  sourceFile: string,
) {
  const workbook = XLSX.read(data, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0] ?? ''];
  if (!sheet) throw new Error('В файле XLSX нет доступного листа.');
  return rowsToLexicon(
    XLSX.utils.sheet_to_json<Row>(sheet, { defval: '' }),
    sourceId,
    sourceFile,
  );
}

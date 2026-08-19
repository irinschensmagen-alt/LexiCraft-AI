import { rowsToLexicon } from './parsers';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export function parsePageRange(value: string, pageCount: number) {
  if (!value.trim()) throw new Error('Укажите страницы для обработки.');
  const pages = new Set<number>();
  for (const token of value.split(',')) {
    const part = token.trim();
    const range = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      if (start > end) throw new Error(`Некорректный диапазон: ${part}`);
      for (let page = start; page <= end; page++) pages.add(page);
    } else if (/^\d+$/.test(part)) pages.add(Number(part));
    else throw new Error(`Некорректная запись страниц: ${part}`);
  }
  const result = [...pages].sort((a, b) => a - b);
  if (result.some((page) => page < 1 || page > pageCount))
    throw new Error(`Страницы должны быть от 1 до ${pageCount}.`);
  return result;
}

export async function inspectPdf(file: File) {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await getDocument({ data, useSystemFonts: true }).promise;
  return { pageCount: pdf.numPages, data };
}

export function rowsFromText(text: string, page: number) {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .flatMap((line) => {
      const match =
        /^(?:(der|die|das)\s+)?([A-Za-zÄÖÜäöüß][^—–;\t]{1,80}?)(?:\s*(?:—|–|;|\t)\s*(.+))?$/.exec(
          line,
        );
      if (!match) return [];
      const article = match[1] ?? '';
      const german = match[2]!.trim();
      if (/�/.test(german) || german.split(/\s+/).length > 8) return [];
      return [
        {
          german,
          russian: match[3]?.trim() ?? '',
          article,
          sourcePage: page,
          sourceRawText: line,
        },
      ];
    });
}

interface PdfTextItem { str: string; transform?: number[]; width?: number }
export function textItemsToLines(items: PdfTextItem[]) {
  const positioned = items
    .filter((item) => item.str.trim())
    .map((item) => ({ text: item.str.trim(), x: item.transform?.[4] ?? 0, y: item.transform?.[5] ?? 0, width: item.width ?? 0 }))
    .sort((a, b) => Math.abs(b.y - a.y) > 2 ? b.y - a.y : a.x - b.x);
  const lines: Array<{ y: number; parts: typeof positioned }> = [];
  for (const item of positioned) {
    const line = lines.find((entry) => Math.abs(entry.y - item.y) <= 2);
    if (line) line.parts.push(item);
    else lines.push({ y: item.y, parts: [item] });
  }
  return lines.map((line) => line.parts.sort((a, b) => a.x - b.x).map((part) => part.text).join(' ').replace(/\s+/g, ' ').trim()).join('\n');
}

export async function extractPdfPages(file: File, pages: number[]) {
  const pdf = await getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    useSystemFonts: true,
  }).promise;
  const rows: Array<Record<string, unknown>> = [];
  for (const pageNumber of pages) {
    const content = await (await pdf.getPage(pageNumber)).getTextContent();
    const text = textItemsToLines(content.items.flatMap((item) => ('str' in item ? [item as PdfTextItem] : [])));
    rows.push(...rowsFromText(text, pageNumber));
  }
  if (!rows.length)
    throw new Error(
      'На выбранных страницах нет надёжного текстового слоя. OCR не выполнялся, повреждённая лексика не сохранена.',
    );
  const result = rowsToLexicon(rows, 'user', file.name);
  const provenance = new Map(rows.map((row) => [String(row.german).normalize('NFC').toLocaleLowerCase('de-DE'), row]));
  result.items = result.items.map((item) => ({
    ...item,
    sourcePage: Number(provenance.get(item.german.toLocaleLowerCase('de-DE'))?.sourcePage) || null,
    sourceRawText: String(provenance.get(item.german.toLocaleLowerCase('de-DE'))?.sourceRawText ?? ''),
    importStatus: item.russian ? 'parsed' : 'needsReview',
  }));
  return result;
}

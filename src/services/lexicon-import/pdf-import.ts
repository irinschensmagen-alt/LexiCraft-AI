import { rowsToLexicon } from './parsers';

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
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await getDocument({ data, useSystemFonts: true }).promise;
  return { pageCount: pdf.numPages, data };
}

function rowsFromText(text: string, page: number) {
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
      const german = `${article ? `${article} ` : ''}${match[2]!.trim()}`;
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

export async function extractPdfPages(file: File, pages: number[]) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdf = await getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    useSystemFonts: true,
  }).promise;
  const rows: Array<Record<string, unknown>> = [];
  for (const pageNumber of pages) {
    const content = await (await pdf.getPage(pageNumber)).getTextContent();
    const text = content.items
      .flatMap((item) => ('str' in item ? [item.str] : []))
      .join('\n');
    rows.push(...rowsFromText(text, pageNumber));
  }
  if (!rows.length)
    throw new Error(
      'На выбранных страницах нет надёжного текстового слоя. OCR не выполнялся, повреждённая лексика не сохранена.',
    );
  const result = rowsToLexicon(rows, 'user', file.name);
  result.items = result.items.map((item, index) => ({
    ...item,
    sourcePage: Number(rows[index]?.sourcePage) || null,
    sourceRawText: String(rows[index]?.sourceRawText ?? ''),
    importStatus: item.russian ? 'parsed' : 'needsReview',
  }));
  return result;
}

import { createCanvas } from '@napi-rs/canvas';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getDocument, type PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker } from 'tesseract.js';

interface OcrPage {
  page: number;
  method: 'text-layer' | 'ocr';
  text: string;
}
interface OcrFile {
  grade: number;
  sourceFile: string;
  pageCount: number;
  pages: OcrPage[];
}

const root = resolve(import.meta.dirname, '..');
const assets = pathToFileURL(resolve(root, 'node_modules/pdfjs-dist') + '/').href;
const output = resolve(root, 'data/generated/wunderkinder-full-ocr');
await mkdir(output, { recursive: true });

async function extractText(page: PDFPageProxy) {
  const content = await page.getTextContent();
  return content.items.flatMap((item) => ('str' in item ? [item.str] : [])).join(' ').replace(/\s+/g, ' ').trim();
}

async function processGrade(grade: number) {
  const folder = resolve(root, `data/lexicon-sources/Wunderkinder plus ${grade}`);
  const files = (await readdir(folder)).filter((file) => extname(file).toLowerCase() === '.pdf').sort();
  const worker = await createWorker(['deu', 'rus']);
  await worker.setParameters({ preserve_interword_spaces: '1' });
  try {
    for (let fileIndex = 0; fileIndex < files.length; fileIndex++) {
      const file = files[fileIndex]!;
      const checkpoint = resolve(output, `grade-${grade}-file-${fileIndex + 1}.json`);
      let saved: OcrFile | null = null;
      try { saved = forceOcr ? null : JSON.parse(await readFile(checkpoint, 'utf8')) as OcrFile; } catch { /* first pass */ }
      const pdf = await getDocument({
        data: new Uint8Array(await readFile(join(folder, file))),
        wasmUrl: assets + 'wasm/',
        standardFontDataUrl: assets + 'standard_fonts/',
      }).promise;
      const pages = saved?.sourceFile === file ? saved.pages : [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        if (pages.some((page) => page.page === pageNumber)) continue;
        const page = await pdf.getPage(pageNumber);
        const embedded = await extractText(page);
        if (!forceOcr && embedded.length >= 80) pages.push({ page: pageNumber, method: 'text-layer', text: embedded });
        else {
          const viewport = page.getViewport({ scale: 0.85 });
          const canvas = createCanvas(viewport.width, viewport.height);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
          const text = (await worker.recognize(canvas.toBuffer('image/jpeg', 72))).data.text.normalize('NFC');
          pages.push({ page: pageNumber, method: 'ocr', text });
        }
        if (pageNumber % 5 === 0 || pageNumber === pdf.numPages)
          await writeFile(checkpoint, JSON.stringify({ grade, sourceFile: file, pageCount: pdf.numPages, pages: pages.sort((a, b) => a.page - b.page) } satisfies OcrFile));
      }
      console.log(`Wunderkinder ${grade}: ${basename(file)} (${pdf.numPages} pages)`);
    }
  } finally { await worker.terminate(); }
}

const forceOcr = process.argv.includes('--force');
const requestedGrades = process.argv.slice(2).map(Number).filter((grade) => grade >= 2 && grade <= 11);
const grades = requestedGrades.length ? requestedGrades : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
let cursor = 0;
async function runner() {
  while (cursor < grades.length) await processGrade(grades[cursor++]!);
}
await Promise.all(Array.from({ length: 4 }, runner));

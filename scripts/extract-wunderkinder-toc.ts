import { createCanvas } from '@napi-rs/canvas';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker } from 'tesseract.js';

const root = resolve(import.meta.dirname, '..');
const pdfAssets = pathToFileURL(resolve(root, 'node_modules/pdfjs-dist') + '/').href;
const out = resolve(root, 'data/generated/wunderkinder-toc-ocr');
await mkdir(out, { recursive: true });

async function extract(grade: number) {
  const folder = resolve(root, `data/lexicon-sources/Wunderkinder plus ${grade}`);
  const files = (await readdir(folder)).filter((file) => extname(file).toLowerCase() === '.pdf');
  if (!files.length) throw new Error(`No PDF for grade ${grade}`);
  const worker = await createWorker(['deu', 'rus']);
  await worker.setParameters({ preserve_interword_spaces: '1' });
  const sources: Array<{ sourceFile: string; pageCount: number; pages: Array<{ page: number; text: string }> }> = [];
  try {
    for (const file of files) {
      const pdf = await getDocument({ data: new Uint8Array(await readFile(join(folder, file))), wasmUrl: pdfAssets + 'wasm/' }).promise;
      const pages: Array<{ page: number; text: string }> = [];
      for (let pageNumber = Math.max(1, pdf.numPages - 9); pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 0.85 });
        const canvas = createCanvas(viewport.width, viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        const text = (await worker.recognize(canvas.toBuffer('image/jpeg', 72))).data.text;
        pages.push({ page: pageNumber, text });
      }
      sources.push({ sourceFile: basename(file), pageCount: pdf.numPages, pages });
    }
  } finally {
    await worker.terminate();
  }
  await writeFile(join(out, `grade-${grade}.json`), JSON.stringify({ grade, files: sources }, null, 2));
  return { grade, files: sources.length, pages: sources.reduce((sum, source) => sum + source.pages.length, 0) };
}

const requestedGrades = process.argv.slice(2).map(Number).filter((grade) => grade >= 2 && grade <= 11);
const grades = requestedGrades.length ? requestedGrades : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const results: unknown[] = [];
let cursor = 0;
async function runner() {
  while (cursor < grades.length) {
    const grade = grades[cursor++]!;
    results.push(await extract(grade));
    console.log(`Wunderkinder ${grade}: source tails OCR complete`);
  }
}
await Promise.all(Array.from({ length: 2 }, runner));
console.log(JSON.stringify(results));

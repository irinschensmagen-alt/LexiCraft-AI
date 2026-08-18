import { createCanvas } from '@napi-rs/canvas';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker } from 'tesseract.js';
const grade = Number(process.argv[2]);
const from = Number(process.argv[3]);
const requestedTo = Number(process.argv[4]);
if (!grade || !from) throw new Error('Usage: grade from-page');
const root = resolve(import.meta.dirname, '..');
const folder = resolve(root, `data/lexicon-sources/Wunderkinder plus ${grade}`);
const files = (await readdir(folder)).filter((file) => extname(file).toLowerCase() === '.pdf').sort();
const sourceFile = files[1];
if (!sourceFile) throw new Error(`Second PDF missing for grade ${grade}`);
const assets = pathToFileURL(resolve(root, 'node_modules/pdfjs-dist') + '/').href;
const pdf = await getDocument({ data: new Uint8Array(await readFile(join(folder, sourceFile))), wasmUrl: assets + 'wasm/' }).promise;
const output = resolve(root, 'data/generated/wunderkinder-full-ocr');
await mkdir(output, { recursive: true });
const worker = await createWorker(['deu', 'rus']);
await worker.setParameters({ preserve_interword_spaces: '1' });
const pages: Array<{ page: number; method: 'ocr'; text: string }> = [];
try {
  const to = Number.isFinite(requestedTo) && requestedTo >= from ? Math.min(requestedTo, pdf.numPages) : pdf.numPages;
  for (let pageNumber = from; pageNumber <= to; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 0.85 });
    const canvas = createCanvas(viewport.width, viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    const text = (await worker.recognize(canvas.toBuffer('image/jpeg', 72))).data.text.normalize('NFC');
    pages.push({ page: pageNumber, method: 'ocr', text });
    if (pageNumber % 5 === 0 || pageNumber === to) await writeFile(resolve(output, `grade-${grade}-file-2-range-${from}-${to}.json`), JSON.stringify({ grade, sourceFile, pageCount: pdf.numPages, pages }));
  }
} finally { await worker.terminate(); }

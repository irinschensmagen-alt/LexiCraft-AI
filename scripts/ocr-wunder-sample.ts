import { createCanvas } from '@napi-rs/canvas';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker } from 'tesseract.js';

const root = resolve(import.meta.dirname, '..');
const path = resolve(
  root,
  process.argv[2] ??
    'data/lexicon-sources/Wunderkinder plus 5/Wunderkinder plus Lehrbuch 5.pdf',
);
const pdfAssets = pathToFileURL(
  resolve(root, 'node_modules/pdfjs-dist') + '/',
).href;
const pdf = await getDocument({
  data: new Uint8Array(await readFile(path)),
  wasmUrl: pdfAssets + 'wasm/',
}).promise;
const worker = await createWorker(['deu', 'rus']);
for (const pageNumber of Array.from(
  { length: Math.min(12, pdf.numPages) },
  (_, index) => pdf.numPages - index,
)) {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1.25 });
  const canvas = createCanvas(viewport.width, viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport })
    .promise;
  const text = (
    await worker.recognize(canvas.toBuffer('image/jpeg', 86))
  ).data.text
    .replace(/\s+/g, ' ')
    .trim();
  console.log(`PAGE ${pageNumber}: ${text.slice(0, 600)}`);
}
await worker.terminate();

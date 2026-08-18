import { createCanvas } from '@napi-rs/canvas';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const source = resolve(process.argv[2]!);
const pageNumber = Number(process.argv[3]);
const target = resolve(process.argv[4]!);
const assets = pathToFileURL(resolve('node_modules/pdfjs-dist') + '/').href;
const pdf = await getDocument({ data: new Uint8Array(await readFile(source)), wasmUrl: assets + 'wasm/' }).promise;
const page = await pdf.getPage(pageNumber);
const viewport = page.getViewport({ scale: 2 });
const canvas = createCanvas(viewport.width, viewport.height);
await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
await writeFile(target, canvas.toBuffer('image/png'));

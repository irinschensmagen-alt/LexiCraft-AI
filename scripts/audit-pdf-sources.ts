import { readFile, readdir } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const root = resolve(import.meta.dirname, '..');
const pdfAssets = pathToFileURL(
  resolve(root, 'node_modules/pdfjs-dist') + '/',
).href;
const folders = (
  await readdir(resolve(root, 'data/lexicon-sources'), {
    withFileTypes: true,
  })
)
  .filter(
    (entry) =>
      entry.isDirectory() &&
      (/^Wunderkinder plus [2-9]$/.test(entry.name) ||
        /^horizonte (5|6|7|8|9|10|11)$/.test(entry.name)),
  )
  .map((entry) => entry.name);

for (const folder of folders) {
  const directory = resolve(root, 'data/lexicon-sources', folder);
  const files = (await readdir(directory)).filter(
    (file) => extname(file).toLowerCase() === '.pdf',
  );
  for (const file of files) {
    const path = join(directory, file);
    const pdf = await getDocument({
      data: new Uint8Array(await readFile(path)),
      wasmUrl: pdfAssets + 'wasm/',
      standardFontDataUrl: pdfAssets + 'standard_fonts/',
    }).promise;
    const pages = [...new Set([1, Math.ceil(pdf.numPages / 2), pdf.numPages])];
    let chars = 0;
    const samples: string[] = [];
    for (const number of pages) {
      const content = await (await pdf.getPage(number)).getTextContent();
      const text = content.items
        .flatMap((item) => ('str' in item ? [item.str] : []))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      chars += text.length;
      samples.push(`p${number}:${text.slice(0, 90)}`);
    }
    console.log(
      JSON.stringify({
        folder,
        file: basename(file),
        pages: pdf.numPages,
        sampledTextChars: chars,
        samples,
      }),
    );
  }
}

import { createCanvas } from '@napi-rs/canvas';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker } from 'tesseract.js';

const root = resolve(import.meta.dirname, '..');
const pdfAssets = pathToFileURL(resolve(root, 'node_modules/pdfjs-dist') + '/').href;
const out = resolve(root, 'data/generated/horizonte-topic-ocr');
await mkdir(out, { recursive: true });
const topics: Record<number, string[]> = {
  7: ["Wie war's in den Ferien?", 'Meine Pl\u00e4ne', 'Freundschaft', 'Bilder und T\u00f6ne', 'Zusammenleben', 'Das gef\u00e4llt mir', 'Mehr \u00fcber mich'],
  8: ['Fitness und Sport', 'Austausch', 'Unsere Feste', 'Berliner Luft', 'Welt und Umwelt', 'Reisen am Rhein', 'Die Abschiedsparty'],
  9: ['Beruf', 'Wohnen', 'Zukunft', 'Essen', 'Gute Besserung!', 'Die Politik und ich', 'Planet Erde', 'Sch\u00f6nheit', 'Spa\u00df haben', 'Technik', 'Gr\u00fcnes Band Deutschland'],
  10: ['Vorbilder', 'Tr\u00e4ume und W\u00fcnsche', 'Familie', 'Geld verdienen und ausgeben', 'Reisen', 'Freundschaft/Liebe/Beziehungen', 'Dreimal Deutsch', 'Berufsleben', 'Arbeitswelt Hotel', 'Gesundheit', 'Sprachenlerner und Genies', 'Mensch und Meer', 'Mach keinen Stress!', 'Schweizer Impressionen', 'Engagement', 'Gl\u00fcck'],
  11: ['Gemeinsam leben', 'Kreativit\u00e4t', 'Forschungsland Deutschland', '(Hoch)Schule', 'Kunst', 'Helfen', 'Zukunft der Arbeitswelt', 'Sport', 'Medien', 'Sprache differenziert', 'Besondere Orte', 'Unternehmen', 'Stadtleben \u2013 Landleben'],
};
const glossaryStarts: Record<number, number> = { 7: 81, 8: 87, 9: 91, 10: 157, 11: 171 };
const verifiedStarts: Record<number, Record<number, string>> = {
  7: { 10: topics[7]![0]!, 14: topics[7]![1]!, 22: topics[7]![2]!, 32: topics[7]![3]!, 40: topics[7]![4]!, 48: topics[7]![5]!, 56: topics[7]![6]! },
  8: { 10: topics[8]![0]!, 13: topics[8]![1]!, 22: topics[8]![2]!, 34: topics[8]![3]!, 42: topics[8]![4]!, 51: topics[8]![5]!, 60: topics[8]![6]! },
  9: { 10: topics[9]![0]!, 14: topics[9]![1]!, 21: topics[9]![2]!, 26: topics[9]![3]!, 33: topics[9]![4]!, 38: topics[9]![5]!, 44: topics[9]![6]!, 50: topics[9]![7]!, 56: topics[9]![8]!, 62: topics[9]![9]!, 68: topics[9]![10]! },
  10: { 10: topics[10]![0]!, 13: topics[10]![1]!, 24: topics[10]![2]!, 31: topics[10]![3]!, 45: topics[10]![4]!, 51: topics[10]![5]!, 60: topics[10]![6]!, 68: topics[10]![7]!, 76: topics[10]![8]!, 84: topics[10]![9]!, 92: topics[10]![10]!, 102: topics[10]![11]!, 114: topics[10]![12]!, 120: topics[10]![13]!, 132: topics[10]![14]!, 138: topics[10]![15]! },
  11: { 11: topics[11]![0]!, 15: topics[11]![1]!, 33: topics[11]![2]!, 41: topics[11]![3]!, 61: topics[11]![4]!, 69: topics[11]![5]!, 85: topics[11]![6]!, 93: topics[11]![7]!, 113: topics[11]![8]!, 121: topics[11]![9]!, 135: topics[11]![10]!, 143: topics[11]![11]!, 151: topics[11]![12]! },
};
async function walk(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? walk(join(folder, entry.name)) : [join(folder, entry.name)]))).flat();
}
function normalized(value: string) {
  return value.normalize('NFC').toLocaleLowerCase('de-DE').replace(/[\u2019']/g, '').replace(/[^a-z\u00e4\u00f6\u00fc\u00df]+/g, ' ').trim();
}
async function extract(grade: number) {
  const pdfs = (await walk(resolve(root, `data/lexicon-sources/horizonte ${grade}`))).filter((file) => extname(file).toLowerCase() === '.pdf');
  const file = pdfs.find((value) => /lehrbuch|учебник/i.test(value)) ?? pdfs.sort((a, b) => a.length - b.length)[0];
  if (!file) throw new Error(`No textbook ${grade}`);
  const pdf = await getDocument({ data: new Uint8Array(await readFile(file)), wasmUrl: pdfAssets + 'wasm/' }).promise;
  const worker = await createWorker('deu');
  const checkpoint = resolve(out, `grade-${grade}.json`);
  let pages: Array<{ page: number; topic: string | null; text: string }> = [];
  try { pages = (JSON.parse(await readFile(checkpoint, 'utf8')) as { pages: typeof pages }).pages; } catch { /* first run */ }
  let current: string | null = null;
  try {
    for (let pageNumber = 10; pageNumber < Math.min(glossaryStarts[grade]!, pdf.numPages); pageNumber++) {
      if (verifiedStarts[grade]?.[pageNumber]) current = verifiedStarts[grade]![pageNumber]!;
      const prior = pages.find((page) => page.page === pageNumber);
      if (prior) { current = prior.topic || current; continue; }
      if (grade === 7 && pageNumber === 31) continue;
      const page = await pdf.getPage(pageNumber);
      const initialViewport = page.getViewport({ scale: 1.1 });
      const viewport = page.getViewport({ scale: 1.1, rotation: initialViewport.width > initialViewport.height ? 90 : 0 });
      const canvas = createCanvas(viewport.width, viewport.height);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const text = (await worker.recognize(canvas.toBuffer('image/jpeg', 68))).data.text;
      const headingText = normalized(text).slice(0, 320);
      const found = topics[grade]!.find((title) => headingText.includes(normalized(title)));
      if (found) current = found;
      pages.push({ page: pageNumber, topic: current, text });
      if (pageNumber % 10 === 0) await writeFile(checkpoint, JSON.stringify({ grade, sourceFile: file.replace(root + '\\', ''), pages: pages.sort((a, b) => a.page - b.page) }, null, 2));
    }
  } finally { await worker.terminate(); }
  await writeFile(checkpoint, JSON.stringify({ grade, sourceFile: file.replace(root + '\\', ''), pages: pages.sort((a, b) => a.page - b.page) }, null, 2));
}
const requestedGrade = Number(process.argv[2]);
for (const grade of [7, 8, 9, 10, 11].filter((value) => !requestedGrade || value === requestedGrade)) await extract(grade);

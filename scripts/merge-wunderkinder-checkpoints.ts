import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..', 'data/generated/wunderkinder-full-ocr');
for (const grade of process.argv.slice(2).map(Number)) {
  const basePath = resolve(root, `grade-${grade}-file-2.json`);
  const base = JSON.parse(await readFile(basePath, 'utf8')) as { pages: Array<{ page: number }> };
  const rangeFiles = (await readdir(root)).filter((file) => file.startsWith(`grade-${grade}-file-2-`) && file.endsWith('.json'));
  const ranges = await Promise.all(rangeFiles.map(async (file) => JSON.parse(await readFile(resolve(root, file), 'utf8')) as typeof base));
  base.pages = [...new Map([...base.pages, ...ranges.flatMap((range) => range.pages)].map((page) => [page.page, page])).values()].sort((a, b) => a.page - b.page);
  await writeFile(basePath, JSON.stringify(base));
}

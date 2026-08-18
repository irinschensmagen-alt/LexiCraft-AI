import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

interface Item {
  grade: number;
  german: string;
  translation: string | null;
  extractionMethod: 'text-layer' | 'ocr';
  topic: string;
}
const file = JSON.parse(
  await readFile(
    resolve(
      import.meta.dirname,
      '../src/data/generated/horizonte.generated.json',
    ),
    'utf8',
  ),
) as { items: Item[] };
function reliable(item: Item) {
  const german = item.german.normalize('NFC');
  const translation = item.translation?.normalize('NFC') ?? '';
  return (
    (german.match(/\(/g)?.length ?? 0) === (german.match(/\)/g)?.length ?? 0) &&
    !/�|[‚„“”]|\b(der|die|das)\s+\1\b/i.test(german) &&
    /[А-Яа-яЁё]/.test(translation) &&
    !/[A-Za-z]|\d+\s*[/|]\s*\d+/.test(translation)
  );
}
console.log(
  JSON.stringify(
    [5, 6, 7, 8, 9, 10, 11].map((grade) => {
      const items = file.items.filter((item) => item.grade === grade);
      const usable = items.filter(reliable).length;
      return {
        grade,
        total: items.length,
        usable,
        needsReview: items.length - usable,
        topics: Object.fromEntries(
          [...new Set(items.map((item) => item.topic))].map((topic) => [
            topic,
            items.filter((item) => item.topic === topic && reliable(item)).length,
          ]),
        ),
      };
    }),
    null,
    2,
  ),
);

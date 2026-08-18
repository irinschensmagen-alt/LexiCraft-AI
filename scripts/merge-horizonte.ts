import { readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const root = resolve(import.meta.dirname, '..', 'src', 'data', 'generated');
const grades = [];
const items = [];
for (let grade = 5; grade <= 11; grade++) {
  const data = JSON.parse(
    await readFile(join(root, `horizonte-${grade}.generated.json`), 'utf8'),
  ) as { items: unknown[] };
  const report = JSON.parse(
    await readFile(join(root, `horizonte-${grade}-import-report.json`), 'utf8'),
  ) as { grades: unknown[] };
  if (grade >= 7) {
    for (const item of data.items as Array<Record<string, unknown>>) {
      item.topic = 'Wörterbuch';
      item.topicId = `horizonte-${grade}-woerterbuch`;
      item.subtopicIds = [];
    }
    for (const gradeReport of report.grades as Array<{
      topics: Array<{ title: string; items: number }>;
    }>) {
      for (const topic of gradeReport.topics)
        topic.items = topic.title === 'Wörterbuch' ? data.items.length : 0;
    }
  }
  items.push(...data.items);
  grades.push(...report.grades);
}
await writeFile(
  join(root, 'horizonte.generated.json'),
  JSON.stringify(
    { schemaVersion: 1, generatedAt: new Date().toISOString(), items },
    null,
    2,
  ) + '\n',
);
await writeFile(
  join(root, 'horizonte-import-report.json'),
  JSON.stringify(
    { generatedAt: new Date().toISOString(), totalItems: items.length, grades },
    null,
    2,
  ) + '\n',
);
console.log(
  JSON.stringify({ totalItems: items.length, grades: grades.length }),
);

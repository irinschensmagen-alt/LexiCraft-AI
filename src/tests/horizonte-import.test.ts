import { describe, expect, it } from 'vitest';
import data from '../data/generated/horizonte.generated.json';
import report from '../data/generated/horizonte-import-report.json';

describe('Horizonte source isolation', () => {
  it('contains source-derived vocabulary for every grade from 5 to 11', () => {
    for (let grade = 5; grade <= 11; grade++)
      expect(
        data.items.filter((item) => item.grade === grade).length,
      ).toBeGreaterThan(0);
  });
  it('never mixes grade identifiers or source references', () => {
    for (const item of data.items) {
      expect(item.id).toContain(`horizonte-${item.grade}-`);
      expect(item.sourceRef).toContain(`horizonte ${item.grade}`);
    }
  });
  it('publishes per-grade files, topics and rejected-record statistics', () => {
    expect(report.grades).toHaveLength(7);
    for (const grade of report.grades) {
      expect(grade.filesProcessed).toBeGreaterThan(0);
      expect(grade.topics.length).toBeGreaterThan(0);
      expect(grade.rejectedRecords).toBeGreaterThanOrEqual(0);
    }
  });
  it('keeps reliable chapter mapping only where the dictionary provides chapter/page references', () => {
    expect(
      data.items
        .filter((item) => item.grade === 5)
        .some((item) => item.topic === 'Meine Familie'),
    ).toBe(true);
    for (const grade of [7, 8, 9, 10, 11])
      expect(
        data.items
          .filter((item) => item.grade === grade)
          .every((item) => item.topic === 'Wörterbuch'),
      ).toBe(true);
  });
});

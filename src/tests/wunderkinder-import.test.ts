import { describe, expect, it } from 'vitest';
import report from '../data/generated/wunderkinder-import-report.json';

describe('Wunderkinder source topic isolation', () => {
  it('publishes source-derived topics independently for grades 2 to 11', () => {
    expect(report.grades.map((entry) => entry.grade)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    for (const grade of report.grades) {
      expect(grade.filesProcessed).toBe(grade.grade >= 10 ? 1 : 2);
      expect(grade.topics.length).toBeGreaterThan(0);
      expect(new Set(grade.topics.map((topic) => topic.title)).size).toBe(grade.topics.length);
    }
  });

  it('does not leak topics between the manually checked grades', () => {
    const topics = (grade: number) => report.grades.find((entry) => entry.grade === grade)!.topics.map((topic) => topic.title);
    expect(topics(2)).toContain('Das sind wir!');
    expect(topics(5)).toContain('Stadt – Land – Fluss');
    expect(topics(9)).toContain('Willkommen in Berlin');
    expect(topics(2)).not.toContain('Willkommen in Berlin');
  });
});

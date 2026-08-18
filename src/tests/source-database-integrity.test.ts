import { describe, expect, it } from 'vitest';
import horizonte from '../data/generated/horizonte.generated.json';
import horizonteReport from '../data/generated/horizonte-import-report.json';
import wunderkinder from '../data/generated/wunderkinder.generated.json';
import wunderkinderReport from '../data/generated/wunderkinder-import-report.json';
import { hasTranscription, isPdfGarbage } from '../services/lexicon-audit/lexicon-audit';

type SourceItem = {
  id: string; grade: number; track: string; source: string; topic: string; topicId: string;
  german: string; translation: string | null; article: string | null; canonicalAnswer: string;
  sourceFile: string; sourcePage: number; sourceRawText: string; needsReview?: boolean;
};
const sources = [
  { items: horizonte.items as SourceItem[], report: horizonteReport, track: 'de_second_foreign', source: 'horizonte' },
  { items: wunderkinder.items as SourceItem[], report: wunderkinderReport, track: 'de_first_foreign', source: 'wunderkinder' },
];

describe('generated school lexicon integrity', () => {
  it('keeps every accepted item inside its track, class, source and topic chain', () => {
    for (const source of sources) for (const item of source.items.filter((entry) => !entry.needsReview)) {
      expect(item.track).toBe(source.track);
      expect(item.source).toBe(source.source);
      expect(item.id).toContain(`${source.source}-${item.grade}-`);
      expect(item.topicId).toContain(`${source.source}-${item.grade}-`);
      expect(item.sourceFile).toContain(source.source === 'horizonte' ? `horizonte ${item.grade}` : `Wunderkinder plus ${item.grade}`);
      expect(item.sourcePage).toBeGreaterThan(0);
      expect(item.sourceRawText.trim().length).toBeGreaterThan(0);
    }
  });

  it('has accepted lexical material for every real UI topic', () => {
    for (const source of sources) for (const grade of source.report.grades) {
      for (const topic of grade.topics.filter((entry) => entry.title !== 'Wörterbuch')) {
        expect(source.items.some((item) => item.grade === grade.grade && item.topic === topic.title && !item.needsReview), `${source.source} ${grade.grade}: ${topic.title}`).toBe(true);
      }
    }
  });

  it('does not publish transcription or known PDF garbage as usable material', () => {
    for (const source of sources) for (const item of source.items.filter((entry) => !entry.needsReview)) {
      expect(hasTranscription(item.german)).toBe(false);
      expect(isPdfGarbage({ lemma: item.german, sourceRawText: item.sourceRawText })).toBe(false);
    }
  });

  it('rejects the previously observed OCR fragments', () => {
    const forbidden = new Set(['Waschi', 'Guten', 'Phoni', 'Inszeniere', 'Strukturalia']);
    for (const source of sources) for (const item of source.items.filter((entry) => !entry.needsReview)) {
      expect(forbidden.has(item.german)).toBe(false);
    }
  });

  it('preserves NFC, umlauts, eszett and confirmed articles in canonical answers', () => {
    const accepted = sources.flatMap((source) => source.items).filter((item) => !item.needsReview);
    for (const item of accepted) {
      expect(item.canonicalAnswer).toBe(item.canonicalAnswer.normalize('NFC'));
      if (item.article) expect(item.canonicalAnswer.toLocaleLowerCase('de-DE').startsWith(`${item.article} `)).toBe(true);
    }
    expect(accepted.some((item) => /[äöüÄÖÜ]/u.test(item.canonicalAnswer))).toBe(true);
    expect(accepted.some((item) => /ß/u.test(item.canonicalAnswer))).toBe(true);
  });

  it('does not claim unverified subtopic links', () => {
    for (const source of sources) for (const item of source.items.filter((entry) => !entry.needsReview)) {
      expect((item as SourceItem & { subtopicIds?: string[] }).subtopicIds ?? []).toEqual([]);
    }
  });
});

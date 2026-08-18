import { describe, expect, it } from 'vitest';
import { auditLexicon, filterLexicalItems, hasTranscription, hasValidGermanForm, isPdfGarbage, type AuditableLexicalItem } from '../services/lexicon-audit/lexicon-audit';

const base: AuditableLexicalItem = {
  id: 'wunder-2-schule-1', track: 'de_first_foreign', grade: 2,
  source: 'wunderkinder', topicId: 'wunder-2-schule', subtopicIds: null,
  lemma: 'Schule', article: 'die', translation: 'школа', canonicalAnswer: 'die Schule',
  sourceFile: 'source.pdf', sourcePage: 10, sourceRawText: 'die Schule — школа',
};

describe('lexicon source audit', () => {
  it('separates track, class, source and topic with AND logic', () => {
    const variants = [base, { ...base, id: 'track', track: 'de_second_foreign' as const }, { ...base, id: 'grade', grade: 3 }, { ...base, id: 'source', source: 'horizonte' }, { ...base, id: 'topic', topicId: 'wunder-2-familie' }];
    expect(filterLexicalItems(variants, { track: 'de_first_foreign', grade: 2, source: 'wunderkinder', topicId: base.topicId, selectedSubtopicIds: new Set() }).map(({ id }) => id)).toEqual([base.id]);
  });

  it('keeps nullable subtopics until a concrete subtopic is selected', () => {
    const tagged = { ...base, id: 'tagged', subtopicIds: ['school-things'] };
    const query = { track: base.track, grade: 2, source: base.source, topicId: base.topicId };
    expect(filterLexicalItems([base, tagged], { ...query, selectedSubtopicIds: new Set() })).toHaveLength(2);
    expect(filterLexicalItems([base, tagged], { ...query, selectedSubtopicIds: new Set(['school-things']) }).map(({ id }) => id)).toEqual(['tagged']);
  });

  it('detects empty topics and cross-track misassignment', () => {
    const wrong = { ...base, id: 'wrong', source: 'horizonte' };
    const audit = auditLexicon([base, wrong], [base.topicId, 'wunder-2-freunde']);
    expect(audit.topicWithoutLexicon).toEqual(['wunder-2-freunde']);
    expect(audit.misassignedLexicalItems.map(({ id }) => id)).toContain('wrong');
  });

  it.each(['bin', 'Dem', 'Sin', 'gem', 'vor', '© Verlag', 'Seite 22'])('rejects PDF garbage %s', (lemma) => expect(isPdfGarbage({ lemma, sourceRawText: lemma })).toBe(true));

  it('preserves article, Umlaut and ß in canonical answers', () => {
    expect(hasValidGermanForm({ lemma: 'Mädchen', article: 'das', canonicalAnswer: 'das Mädchen' })).toBe(true);
    expect(hasValidGermanForm({ lemma: 'Straße', article: 'die', canonicalAnswer: 'die Straße' })).toBe(true);
    expect(hasValidGermanForm({ lemma: 'mädchen', article: 'das', canonicalAnswer: 'das mädchen' })).toBe(false);
  });

  it('detects phonetic transcription but not grammatical brackets', () => {
    expect(hasTranscription('Schule [\u02c8\u0283u\u02d0l\u0259]')).toBe(true);
    expect(hasTranscription('Schule [Plural: Schulen]')).toBe(false);
    expect(hasTranscription('как читается: шуле')).toBe(true);
  });
});

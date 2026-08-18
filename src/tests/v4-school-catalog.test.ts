import { describe, expect, it } from 'vitest';
import {
  GERMAN_SCHOOL_VOCABULARY,
  SCHOOL_LEXICAL_TOPICS,
  SCHOOL_TEACHING_MATERIAL_SETS,
  TEACHING_MATERIAL_SERIES,
  filterSchoolVocabulary,
  getSets,
  getSubtopics,
  getTopics,
} from '../data/school/german-school-catalog';
import { SCHOOL_GRADES } from '../domain/shared/catalog.types';

describe('V4 German school lexical catalog', () => {
  it('supports only German school grades 1–11 in the active catalog', () => {
    expect(SCHOOL_GRADES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(
      GERMAN_SCHOOL_VOCABULARY.every(
        (item) =>
          item.language === 'de' && item.educationContexts.includes('school'),
      ),
    ).toBe(true);
  });
  it('keeps first and second foreign series independent', () => {
    expect(TEACHING_MATERIAL_SERIES.map((item) => item.id)).toEqual([
      'wunderkinder-plus',
      'horizonte',
    ]);
    expect(getSets('de_first_foreign', 5).map((item) => item.id)).toEqual([
      'wunderkinder-plus-5',
    ]);
    expect(getSets('de_second_foreign', 5).map((item) => item.id)).toEqual([
      'horizonte-5',
    ]);
  });
  it('resolves class → set → German topic → subtopics', () => {
    const set = getSets('de_first_foreign', 5)[0]!;
    const topics = getTopics(set.id);
    expect(topics.length).toBeGreaterThan(2);
    expect(topics.every((topic) => /^[A-ZÄÖÜ]/.test(topic.titleDe))).toBe(true);
    expect(getSubtopics(topics[0]!.id).length).toBeGreaterThan(1);
    expect(getSets('de_second_foreign', 4)).toEqual([]);
  });
  it('changes topics and vocabulary with teaching material', () => {
    const firstTopics = getTopics('wunderkinder-plus-5').map((item) => item.id);
    const secondTopics = getTopics('horizonte-5').map((item) => item.id);
    expect(firstTopics).not.toEqual(secondTopics);
    const first = filterSchoolVocabulary({
      track: 'de_first_foreign',
      grade: 5,
      setId: 'wunderkinder-plus-5',
      topicId: firstTopics[0]!,
      subtopicIds: [],
      unitTypes: [],
      partsOfSpeech: [],
    });
    const second = filterSchoolVocabulary({
      track: 'de_second_foreign',
      grade: 5,
      setId: 'horizonte-5',
      topicId: secondTopics[0]!,
      subtopicIds: [],
      unitTypes: [],
      partsOfSpeech: [],
    });
    expect(
      first.every((item) => item.languageProgramTrack === 'de_first_foreign'),
    ).toBe(true);
    expect(
      second.every((item) => item.languageProgramTrack === 'de_second_foreign'),
    ).toBe(true);
  });
  it('applies OR logic to subtopics and multi-select lexical filters', () => {
    const all = filterSchoolVocabulary({
      track: 'de_first_foreign',
      grade: 5,
      setId: 'wunderkinder-plus-5',
      topicId: 'de-first-family',
      subtopicIds: [],
      unitTypes: [],
      partsOfSpeech: [],
    });
    const subtopicIds = getSubtopics('de-first-family').map((item) => item.id);
    const filtered = filterSchoolVocabulary({
      track: 'de_first_foreign',
      grade: 5,
      setId: 'wunderkinder-plus-5',
      topicId: 'de-first-family',
      subtopicIds,
      unitTypes: ['word', 'collocation'],
      partsOfSpeech: ['noun', 'verb'],
    });
    expect(filtered.length).toBeGreaterThan(0);
    expect(
      filtered.every((item) =>
        item.subtopicIds?.some((id) => subtopicIds.includes(id)),
      ),
    ).toBe(true);
    expect(all.length).toBeGreaterThanOrEqual(filtered.length);
  });
  it('provides a 20+ item set and a 15+ item thematic demo path for both priorities', () => {
    for (const [track, setId] of [
      ['de_first_foreign', 'wunderkinder-plus-5'],
      ['de_second_foreign', 'horizonte-5'],
    ] as const) {
      const setItems = GERMAN_SCHOOL_VOCABULARY.filter(
        (item) =>
          item.languageProgramTrack === track &&
          item.teachingMaterialSetIds.includes(setId),
      );
      expect(setItems.length).toBeGreaterThanOrEqual(20);
      const largestTopic = Math.max(
        ...getTopics(setId).map(
          (topic) =>
            setItems.filter((item) => item.topicId === topic.id).length,
        ),
      );
      expect(largestTopic).toBeGreaterThanOrEqual(15);
    }
  });
  it('labels demo vocabulary honestly and exposes official links from data', () => {
    expect(
      GERMAN_SCHOOL_VOCABULARY.every(
        (item) => item.provenanceLabel === 'lexicraftAuthorBase',
      ),
    ).toBe(true);
    expect(
      SCHOOL_TEACHING_MATERIAL_SETS.find(
        (item) => item.id === 'wunderkinder-plus-5',
      )?.officialMaterials[0]?.url,
    ).toMatch(/^https:\/\//);
    expect(SCHOOL_LEXICAL_TOPICS.every((topic) => topic.titleDe)).toBe(true);
  });
});

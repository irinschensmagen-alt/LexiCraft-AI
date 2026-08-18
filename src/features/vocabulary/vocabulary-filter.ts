import type { VocabularyItem } from '../../domain/vocabulary/vocabulary.types';

export interface VocabularyFilters {
  language: string;
  educationContext: string;
  languageProgramTrack: string;
  grade: string;
  cefrLevel: string;
  curriculumDepth: string;
  teachingMaterialSetId: string;
  componentType: string;
  topicFamily: string;
  topicId: string;
  subtopic: string;
  lexicalUnitType: string;
  partOfSpeech: string;
  lexicalComplexity: string;
  rkiContext: string;
  torflCode: string;
  languageDomain: string;
  professionalField: string;
  professionalDepth: string;
  sourceId: string;
  query: string;
}

export const EMPTY_FILTERS: VocabularyFilters = {
  language: 'de',
  educationContext: 'school',
  languageProgramTrack: 'de_first_foreign',
  grade: '',
  cefrLevel: '',
  curriculumDepth: '',
  teachingMaterialSetId: '',
  componentType: '',
  topicFamily: '',
  topicId: '',
  subtopic: '',
  lexicalUnitType: '',
  partOfSpeech: '',
  lexicalComplexity: '',
  rkiContext: '',
  torflCode: '',
  languageDomain: '',
  professionalField: '',
  professionalDepth: '',
  sourceId: '',
  query: '',
};

export type AdaptiveFilterId = Exclude<
  keyof VocabularyFilters,
  'language' | 'query'
>;
export function getAdaptiveFilterIds(
  language: string,
  context: string,
): AdaptiveFilterId[] {
  if (language === 'ru')
    return [
      'educationContext',
      'grade',
      'topicFamily',
      'topicId',
      'subtopic',
      'lexicalUnitType',
      'partOfSpeech',
      'lexicalComplexity',
    ];
  if (language === 'rki')
    return [
      'rkiContext',
      'educationContext',
      'torflCode',
      'cefrLevel',
      'languageDomain',
      'professionalField',
      'professionalDepth',
      'teachingMaterialSetId',
      'sourceId',
      'topicFamily',
      'topicId',
      'subtopic',
      'lexicalUnitType',
      'partOfSpeech',
      'lexicalComplexity',
    ];
  if (context === 'university')
    return [
      'educationContext',
      'cefrLevel',
      'languageDomain',
      'professionalField',
      'teachingMaterialSetId',
      'sourceId',
      'topicId',
      'lexicalUnitType',
      'partOfSpeech',
      'lexicalComplexity',
    ];
  if (context === 'professionalLanguage')
    return [
      'educationContext',
      'cefrLevel',
      'professionalField',
      'professionalDepth',
      'sourceId',
      'topicId',
      'lexicalUnitType',
      'partOfSpeech',
      'lexicalComplexity',
    ];
  return [
    'educationContext',
    'languageProgramTrack',
    'grade',
    'cefrLevel',
    'curriculumDepth',
    'teachingMaterialSetId',
    'componentType',
    'topicFamily',
    'topicId',
    'subtopic',
    'lexicalUnitType',
    'partOfSpeech',
    'lexicalComplexity',
  ];
}

export function filterVocabulary(
  items: VocabularyItem[],
  filters: VocabularyFilters,
): VocabularyItem[] {
  const query = filters.query.trim().toLocaleLowerCase('ru');
  return items.filter(
    (item) =>
      item.active &&
      (!filters.language || item.language === filters.language) &&
      (!filters.educationContext ||
        item.educationContexts.includes(filters.educationContext as never)) &&
      (!filters.languageProgramTrack ||
        item.languageProgramTrack === filters.languageProgramTrack) &&
      (!filters.grade || item.schoolGrades?.includes(Number(filters.grade))) &&
      (!filters.cefrLevel ||
        item.cefrLevels.includes(filters.cefrLevel as never)) &&
      (!filters.curriculumDepth ||
        item.curriculumDepth === filters.curriculumDepth) &&
      (!filters.teachingMaterialSetId ||
        item.teachingMaterialSetIds.includes(filters.teachingMaterialSetId)) &&
      (!filters.componentType ||
        item.sourceRefs.some(
          (ref) => ref.componentType === filters.componentType,
        )) &&
      (!filters.topicFamily || item.topicFamily === filters.topicFamily) &&
      (!filters.topicId || item.topicId === filters.topicId) &&
      (!filters.subtopic || item.subtopic === filters.subtopic) &&
      (!filters.lexicalUnitType ||
        item.lexicalUnitType === filters.lexicalUnitType) &&
      (!filters.partOfSpeech || item.partOfSpeech === filters.partOfSpeech) &&
      (!filters.lexicalComplexity ||
        item.lexicalComplexity === filters.lexicalComplexity) &&
      (!filters.rkiContext || item.rkiContext === filters.rkiContext) &&
      (!filters.torflCode || item.torflCode === filters.torflCode) &&
      (!filters.languageDomain ||
        item.languageDomain === filters.languageDomain) &&
      (!filters.professionalField ||
        item.professionalField === filters.professionalField) &&
      (!filters.professionalDepth ||
        item.professionalDepth === filters.professionalDepth) &&
      (!filters.sourceId ||
        item.sourceId === filters.sourceId ||
        item.sourceRefs.some((ref) => ref.sourceId === filters.sourceId)) &&
      (!query ||
        [item.displayForm, item.lemma, ...item.translationsRu].some((value) =>
          value.toLocaleLowerCase('ru').includes(query),
        )),
  );
}

export function chooseRandomIds(
  items: VocabularyItem[],
  requested: number,
  random = Math.random,
): string[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex]!,
      shuffled[index]!,
    ];
  }
  return shuffled
    .slice(0, Math.min(Math.max(0, requested), shuffled.length))
    .map((item) => item.id);
}

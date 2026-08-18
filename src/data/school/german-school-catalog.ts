import type {
  SchoolLexicalTopic,
  SchoolTeachingMaterialSet,
  TeachingMaterialSeries,
} from '../../domain/lexical-control/lexical-control.types';
import type { VocabularyItem } from '../../domain/vocabulary/vocabulary.types';
import { GERMAN_VOCABULARY } from '../vocabulary/vocabulary-catalog';

export const TEACHING_MATERIAL_SERIES: TeachingMaterialSeries[] = [
  {
    id: 'wunderkinder-plus',
    title: 'Вундеркинды Плюс',
    track: 'de_first_foreign',
    publisher: 'Просвещение',
    active: true,
  },
  {
    id: 'horizonte',
    title: 'Горизонты',
    track: 'de_second_foreign',
    publisher: 'Просвещение',
    active: true,
  },
];
const publisherCatalog =
  'https://media.prosv.ru/content/?from=subject-list-main&subject=15';
export const SCHOOL_TEACHING_MATERIAL_SETS: SchoolTeachingMaterialSet[] = [
  ...Array.from({ length: 11 }, (_, index) => {
    const grade = index + 1;
    return {
      id: `wunderkinder-plus-${grade}`,
      seriesId: 'wunderkinder-plus',
      title: `Вундеркинды Плюс · ${grade} класс`,
      track: 'de_first_foreign' as const,
      grade,
      cefrLevels:
        grade <= 2
          ? ['Pre-A1' as const]
          : grade <= 6
            ? ['A1' as const]
            : grade <= 9
              ? ['A2' as const]
              : ['B1' as const],
      approvalStatus: 'notVerified' as const,
      officialMaterials: [
        {
          id: `wunder-digital-${grade}`,
          type: 'digitalVersion' as const,
          label: 'Официальный каталог электронных версий',
          url: publisherCatalog,
        },
      ],
      topicIds:
        grade === 5
          ? [
              'de-first-family',
              'de-first-school',
              'de-first-future',
              'de-first-environment',
            ]
          : [],
      active: true,
    };
  }),
  ...Array.from({ length: 7 }, (_, index) => {
    const grade = index + 5;
    return {
      id: `horizonte-${grade}`,
      seriesId: 'horizonte',
      title: `Горизонты · ${grade} класс`,
      track: 'de_second_foreign' as const,
      grade,
      cefrLevels:
        grade <= 6
          ? ['A1' as const]
          : grade <= 9
            ? ['A2' as const]
            : ['B1' as const],
      approvalStatus: 'notVerified' as const,
      officialMaterials: [
        {
          id: `horizonte-digital-${grade}`,
          type: 'digitalVersion' as const,
          label: 'Официальный каталог электронных версий',
          url: publisherCatalog,
        },
      ],
      topicIds:
        grade === 5
          ? [
              'de-second-acquaintance',
              'de-second-city',
              'de-second-free-time',
              'de-second-food',
            ]
          : [],
      active: true,
    };
  }),
];

const sub = (values: string[]) =>
  values.map((titleDe) => ({
    id: titleDe.toLocaleLowerCase('de').replace(/[^a-zа-яё]+/gi, '-'),
    titleDe,
  }));
export const SCHOOL_LEXICAL_TOPICS: SchoolLexicalTopic[] = [
  {
    id: 'de-first-family',
    titleDe: 'Familie und Freunde',
    track: 'de_first_foreign',
    grade: 5,
    teachingMaterialSetIds: ['wunderkinder-plus-5'],
    subtopics: sub(['Familie', 'Freunde']),
  },
  {
    id: 'de-first-school',
    titleDe: 'Schule und Bildung',
    track: 'de_first_foreign',
    grade: 5,
    teachingMaterialSetIds: ['wunderkinder-plus-5'],
    subtopics: sub(['Schulleben', 'Lernen']),
  },
  {
    id: 'de-first-future',
    titleDe: 'Beruf und Gesellschaft',
    track: 'de_first_foreign',
    grade: 5,
    teachingMaterialSetIds: ['wunderkinder-plus-5'],
    subtopics: sub(['Beruf', 'Gesellschaft']),
  },
  {
    id: 'de-first-environment',
    titleDe: 'Umwelt und Medien',
    track: 'de_first_foreign',
    grade: 5,
    teachingMaterialSetIds: ['wunderkinder-plus-5'],
    subtopics: sub(['Umwelt', 'Digitale Welt']),
  },
  {
    id: 'de-second-acquaintance',
    titleDe: 'Kennenlernen und Alltag',
    track: 'de_second_foreign',
    grade: 5,
    teachingMaterialSetIds: ['horizonte-5'],
    subtopics: sub(['Kennenlernen', 'Tagesablauf', 'Familie', 'Schule']),
  },
  {
    id: 'de-second-city',
    titleDe: 'Stadt und Verkehr',
    track: 'de_second_foreign',
    grade: 5,
    teachingMaterialSetIds: ['horizonte-5'],
    subtopics: sub(['Stadt', 'Verkehr', 'Natur', 'Medien']),
  },
  {
    id: 'de-second-free-time',
    titleDe: 'Freizeit und Ferien',
    track: 'de_second_foreign',
    grade: 5,
    teachingMaterialSetIds: ['horizonte-5'],
    subtopics: sub(['Hobbys', 'Ferien', 'Beruf', 'Freunde']),
  },
  {
    id: 'de-second-food',
    titleDe: 'Essen und Einkaufen',
    track: 'de_second_foreign',
    grade: 5,
    teachingMaterialSetIds: ['horizonte-5'],
    subtopics: sub(['Essen und Trinken', 'Einkaufen']),
  },
];
const subtopicDe: Record<string, string> = {
  Семья: 'Familie',
  Друзья: 'Freunde',
  'Школьная жизнь': 'Schulleben',
  Учёба: 'Lernen',
  Профессия: 'Beruf',
  Общество: 'Gesellschaft',
  Экология: 'Umwelt',
  'Цифровой мир': 'Digitale Welt',
  Знакомство: 'Kennenlernen',
  'Распорядок дня': 'Tagesablauf',
  Транспорт: 'Verkehr',
  Город: 'Stadt',
  Хобби: 'Hobbys',
  Каникулы: 'Ferien',
  Еда: 'Essen und Trinken',
  Покупки: 'Einkaufen',
};
const subtopicId = (value: string) =>
  value.toLocaleLowerCase('de').replace(/[^a-zа-яё]+/gi, '-');
export const GERMAN_SCHOOL_VOCABULARY: VocabularyItem[] = GERMAN_VOCABULARY.map(
  (item) => {
    const first = item.languageProgramTrack === 'de_first_foreign';
    const subtopic =
      subtopicDe[item.subtopic ?? ''] ?? item.subtopic ?? 'Allgemein';
    return {
      ...item,
      schoolGrades: [5],
      curriculumDepth: first ? 'advanced' : 'basic',
      teachingMaterialSetIds: [first ? 'wunderkinder-plus-5' : 'horizonte-5'],
      subtopic,
      subtopicIds: [subtopicId(subtopic)],
      headPartOfSpeech: item.partOfSpeech,
      canonicalForm: item.displayForm,
      acceptedAnswers: [item.displayForm, item.lemma],
      acceptedForms: [item.displayForm],
      provenanceLabel: 'lexicraftAuthorBase',
      sourceId: 'system-demo',
      sourceType: 'systemDemo',
      sourceStatus: 'reference',
    };
  },
);

export function getSets(track: string, grade: number) {
  return SCHOOL_TEACHING_MATERIAL_SETS.filter(
    (set) =>
      set.track === track &&
      set.grade === grade &&
      set.active &&
      set.approvalStatus !== 'legacy',
  );
}
export function getTopics(setId: string) {
  return SCHOOL_LEXICAL_TOPICS.filter((topic) =>
    topic.teachingMaterialSetIds.includes(setId),
  );
}
export function getSubtopics(topicId: string) {
  return (
    SCHOOL_LEXICAL_TOPICS.find((topic) => topic.id === topicId)?.subtopics ?? []
  );
}
export interface SchoolVocabularyQuery {
  track: string;
  grade: number;
  setId: string;
  topicId: string;
  subtopicIds: string[];
  unitTypes: string[];
  partsOfSpeech: string[];
  query?: string;
}
export function filterSchoolVocabulary(query: SchoolVocabularyQuery) {
  const subtopics = new Set(query.subtopicIds);
  const units = new Set(query.unitTypes);
  const parts = new Set(query.partsOfSpeech);
  const search = query.query?.trim().toLocaleLowerCase('de') ?? '';
  return GERMAN_SCHOOL_VOCABULARY.filter(
    (item) =>
      item.languageProgramTrack === query.track &&
      item.schoolGrades?.includes(query.grade) &&
      item.teachingMaterialSetIds.includes(query.setId) &&
      item.topicId === query.topicId &&
      (subtopics.size === 0 ||
        item.subtopicIds?.some((id) => subtopics.has(id))) &&
      (units.size === 0 || units.has(item.lexicalUnitType)) &&
      (parts.size === 0 ||
        parts.has(item.headPartOfSpeech ?? item.partOfSpeech)) &&
      (!search ||
        [item.displayForm, ...item.translationsRu].some((value) =>
          value.toLocaleLowerCase('de').includes(search),
        )),
  );
}

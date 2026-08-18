import type {
  CefrLevel,
  DifficultyLevel,
  EducationContext,
  CurriculumDepth,
  LanguageDomain,
  LanguageProgramTrack,
  LexicalComplexity,
  ProfessionalDepth,
  LanguageCode,
} from '../shared/catalog.types';

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'numeral'
  | 'preposition'
  | 'conjunction'
  | 'particle'
  | 'interjection'
  | 'article'
  | 'properNoun'
  | 'other';

export type LexicalUnitType =
  | 'word'
  | 'phrase'
  | 'collocation'
  | 'fixedExpression'
  | 'sentence'
  | 'grammarExample'
  | 'dialogueReplica';
export type VocabularySourceType =
  | 'federalProgram'
  | 'federalTextbookMetadata'
  | 'goetheOfficial'
  | 'rkiStateStandard'
  | 'rkiOfficialTest'
  | 'systemDemo'
  | 'userMaterial';
export type ContentRightsStatus =
  | 'originalDemo'
  | 'metadataOnly'
  | 'officialOpenMaterial'
  | 'licensed'
  | 'userOwned';

export interface ContentSourceReference {
  sourceId: string;
  teachingMaterialSetId?: string;
  componentType?: string;
  grade?: number;
  module?: string;
  unit?: string;
  lesson?: string;
  topic?: string;
  page?: string;
  section?: string;
  originalContext?: string;
}

export interface GermanVocabularyData {
  kind: 'german';
  article?: 'der' | 'die' | 'das';
  gender?: 'masculine' | 'feminine' | 'neuter';
  plural?: string;
  infinitive?: string;
  praesens3sg?: string;
  praeteritum?: string;
  partizipII?: string;
  auxiliary?: 'haben' | 'sein';
  comparative?: string;
  superlative?: string;
}

export interface RussianVocabularyData {
  kind: 'russian';
  gender?: 'masculine' | 'feminine' | 'neuter' | 'common';
  number?: 'singular' | 'plural' | 'both';
  stress?: string;
  caseForms?: Partial<
    Record<'nom' | 'gen' | 'dat' | 'acc' | 'ins' | 'prep', string>
  >;
  orthographicRule?: string;
  grammarRule?: string;
  synonyms?: string[];
  antonyms?: string[];
  wordFormation?: string[];
}

export interface RkiVocabularyData {
  kind: 'rki';
  communicativeSituation?: string;
  grammarPattern?: string;
  collocations?: string[];
}

export type LanguageSpecificData =
  GermanVocabularyData | RussianVocabularyData | RkiVocabularyData;

export interface VocabularyItem {
  id: string;
  language: LanguageCode;
  educationContexts: EducationContext[];
  languageProgramTrack?: LanguageProgramTrack;
  curriculumId?: string;
  curriculumDepth?: CurriculumDepth;
  cefrLevels: CefrLevel[];
  schoolGrades?: number[];
  collegeYears?: number[];
  universityYears?: number[];
  topicId: string;
  topicFamily?: string;
  lexicalBlock?: string;
  subtopic?: string;
  lexicalUnitType: LexicalUnitType;
  lemma: string;
  displayForm: string;
  partOfSpeech: PartOfSpeech;
  headPartOfSpeech?: PartOfSpeech;
  subtopicIds?: string[];
  canonicalForm?: string;
  acceptedAnswers?: string[];
  acceptedForms?: string[];
  provenanceLabel?: 'fromTeachingMaterial' | 'lexicraftAuthorBase';
  translationsRu: string[];
  exampleTarget?: string;
  exampleRu?: string;
  imageUrl?: string;
  audioUrl?: string;
  difficulty: DifficultyLevel;
  lexicalComplexity: LexicalComplexity;
  frequency?: number;
  register?: string;
  domain?: string;
  languageDomain?: LanguageDomain;
  professionalField?: string;
  professionalDepth?: ProfessionalDepth;
  academicField?: string;
  tags: string[];
  methodicalTags: string[];
  teachingMaterialSetIds: string[];
  sourceType: VocabularySourceType;
  sourceId: string;
  sourceStatus: string;
  sourceRefs: ContentSourceReference[];
  audioRefs: string[];
  imageRefs: string[];
  licenseInfo: string;
  contentRightsStatus: ContentRightsStatus;
  learningGoals?: string[];
  skills?: string[];
  lessonPurposes?: string[];
  supportLevels?: string[];
  interactionModes?: string[];
  rkiContext?: string;
  torflCode?: string;
  active: boolean;
  importStatus?: 'verified' | 'parsed' | 'needsReview' | 'rejected';
  sourceRawText?: string;
  languageData: LanguageSpecificData;
}

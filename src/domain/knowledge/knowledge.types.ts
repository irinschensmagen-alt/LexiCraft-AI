import type {
  CefrLevel,
  CurriculumDepth,
  GermanProgramTrack,
  LanguageProgramTrack,
  ProfessionalDepth,
} from '../shared/catalog.types';

export type SourceStatus =
  'current' | 'transition' | 'legacy' | 'verificationRequired' | 'reference';
export type AuthorityLevel =
  | 'governmentNormative'
  | 'stateInstitution'
  | 'verifiedPublisher'
  | 'officialExamProvider'
  | 'practiceEvidence'
  | 'userProvided';
export type TextbookApprovalStatus =
  | 'currentFederalList'
  | 'transitionAllowed'
  | 'legacy'
  | 'notVerified'
  | 'userProvided';
export type TeachingMaterialComponentType =
  | 'textbook'
  | 'workbook'
  | 'assessment'
  | 'teacherBook'
  | 'audio'
  | 'digitalSupplement'
  | 'grammarBook'
  | 'vocabularyBook';
export type ApprovalScope =
  | 'stateStandardSource'
  | 'officialTestingMaterial'
  | 'universityRecommended'
  | 'publisherMaterial'
  | 'userMaterial'
  | 'higherEducationReference';

export interface KnowledgeSource {
  id: string;
  title: string;
  sourceType: string;
  authorityLevel: AuthorityLevel;
  organization: string;
  url: string;
  documentNumber?: string;
  documentDate?: string;
  validFrom?: string;
  validTo?: string;
  status: SourceStatus;
  notes: string;
}
export interface TeachingMaterialSet {
  id: string;
  language: string;
  languageProgramTrack: LanguageProgramTrack;
  title: string;
  authors: string[];
  publisher: string;
  gradeRange: [number, number] | null;
  cefrRange: [CefrLevel, CefrLevel];
  curriculumDepth?: CurriculumDepth;
  approvalStatus: TextbookApprovalStatus;
  approvalScope: ApprovalScope;
  federalListSourceId?: string;
  validTo?: string;
  editionYear?: number;
  officialPageUrl?: string;
  officialDigitalVersionUrl?: string;
  audioUrl?: string;
  components: TeachingMaterialComponentType[];
  active: boolean;
}
export interface CurriculumTrack {
  id: string;
  languageProgramTrack: GermanProgramTrack;
  title: string;
  federalProgramSourceId: string;
  recommendedGrades: number[];
  recommendedCefrLevels: CefrLevel[];
  curriculumDepth: CurriculumDepth[];
  topicSequence: string[];
  teachingMaterialSetIds: string[];
  lexicalBlocks: string[];
  grammarProfileIds: string[];
}
export interface TopicDefinition {
  id: string;
  language: string;
  title: string;
  topicFamily: string;
  recommendedGrades: number[];
  recommendedCefrLevels: CefrLevel[];
  languageProgramTracks: LanguageProgramTrack[];
  educationContexts: string[];
  teachingMaterialSetIds: string[];
  subtopics: string[];
  lexicalBlocks: string[];
}
export interface RkiLevelProfile {
  torflCode: 'ТЭУ' | 'ТБУ' | 'ТРКИ-I' | 'ТРКИ-II' | 'ТРКИ-III' | 'ТРКИ-IV';
  cefrEquivalent: CefrLevel;
  titleRu: string;
  communicativeDescription: string;
  lexicalMinimumSourceIds: string[];
  grammarStandardSourceIds: string[];
  typicalTestSourceIds: string[];
  targetAudience: string[];
}
export interface RkiStandardSource {
  id: string;
  title: string;
  category:
    'stateStandard' | 'lexicalMinimum' | 'typicalTest' | 'professionalModule';
  organization: string;
  sourceId: string;
  approvalScope: ApprovalScope;
}
export interface ExamFramework {
  id: string;
  examProvider: string;
  examName: string;
  cefrLevel: CefrLevel | 'multiLevel';
  audience: string;
  skills: string[];
  officialRequirementsUrl: string;
  officialPracticeUrl?: string;
  officialVocabularyUrl?: string;
  vocabularyOrientation?: number;
  grammarProfileSource?: string;
  active: boolean;
}
export interface GrammarProfile {
  id: string;
  language: string;
  cefrLevel: CefrLevel;
  educationContext: string;
  languageProgramTrack: LanguageProgramTrack;
  grammarTopic: string;
  subtopics: string[];
  recommendedGrades: number[];
  sourceIds: string[];
  examFrameworkIds: string[];
}
export interface UserMaterial {
  id: string;
  title: string;
  type: 'pdf' | 'url' | 'audio' | 'text' | 'image' | 'docx';
  status: 'imported' | 'extracted' | 'analyzed' | 'indexed';
  sourceUrl?: string;
  selectedPages?: string;
  provenance: string;
  rightsConfirmed: boolean;
}
export interface AudioResource {
  id: string;
  kind: 'systemAudio' | 'userAudio';
  title: string;
  language: string;
  cefrLevel?: CefrLevel;
  topic: string;
  sourceId: string;
  duration: number;
  transcript?: string;
  linkedVocabularyIds: string[];
  linkedContentUnitIds: string[];
  licenseInfo: string;
}
export interface ProfessionalProfile {
  id: string;
  field:
    | 'medicine'
    | 'nursing'
    | 'law'
    | 'economics'
    | 'pedagogy'
    | 'IT'
    | 'engineering'
    | 'tourism'
    | 'hospitality'
    | 'linguistics'
    | 'biology'
    | 'history'
    | 'business'
    | 'other';
  title: string;
  depths: ProfessionalDepth[];
}

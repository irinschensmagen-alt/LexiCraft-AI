export const CEFR_LEVELS = [
  'Pre-A1',
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const EDUCATION_CONTEXTS = [
  'school',
  'college',
  'university',
  'adultEducation',
  'rki',
  'professionalLanguage',
  'academicLanguage',
  'examPreparation',
] as const;
export type EducationContext = (typeof EDUCATION_CONTEXTS)[number];

export type LanguageCode = string;
export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export const SCHOOL_GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
export type SchoolGrade = (typeof SCHOOL_GRADES)[number];
export type SchoolStage = 'primarySchool' | 'basicSecondary' | 'upperSecondary';
export type CurriculumDepth = 'basic' | 'advanced';
export type LanguageDomain = 'general' | 'academic' | 'professional';
export type LexicalComplexity = 'basic' | 'intermediate' | 'advanced';
export type TaskDifficulty = 'basic' | 'standard' | 'advanced';
export type ProfessionalDepth =
  'generalProfessional' | 'fieldSpecific' | 'specialist' | 'expert';
export type GermanProgramTrack = 'de_first_foreign' | 'de_second_foreign';
export type LanguageProgramTrack = GermanProgramTrack | 'rki' | 'ru_native';

export interface Topic {
  id: string;
  language: LanguageCode;
  title: string;
  parentId?: string;
  cefrLevels: CefrLevel[];
  educationContexts: EducationContext[];
  active: boolean;
}

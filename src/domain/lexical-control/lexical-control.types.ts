import type { CefrLevel, GermanProgramTrack } from '../shared/catalog.types';
import type { GeneratedTask } from '../tasks/answer-key.types';

export interface OfficialMaterialLink {
  id: string;
  type:
    | 'textbook'
    | 'digitalVersion'
    | 'workbook'
    | 'audio'
    | 'teacherBook'
    | 'other';
  label: string;
  url: string;
}
export interface TeachingMaterialSeries {
  id: string;
  title: string;
  track: GermanProgramTrack;
  publisher: string;
  active: boolean;
}
export interface SchoolTeachingMaterialSet {
  id: string;
  seriesId: string;
  title: string;
  track: GermanProgramTrack;
  grade: number;
  cefrLevels: CefrLevel[];
  approvalStatus:
    | 'currentFederalList'
    | 'transitionAllowed'
    | 'legacy'
    | 'notVerified'
    | 'userProvided';
  officialMaterials: OfficialMaterialLink[];
  topicIds: string[];
  active: boolean;
}
export interface SchoolLexicalTopic {
  id: string;
  titleDe: string;
  track: GermanProgramTrack;
  grade: number;
  teachingMaterialSetIds: string[];
  subtopics: Array<{ id: string; titleDe: string }>;
}

export type ControlFormat = 'game' | 'gameExercise' | 'dictionaryDictation';
export type TemplateCategory = 'control' | 'correction';
export type LexicalControlTemplateId =
  | 'lexicalSprint'
  | 'digitalBingo'
  | 'findPair'
  | 'wordInContext'
  | 'trueFalseDetector'
  | 'buildWord'
  | 'missingLetters'
  | 'tripleConnection'
  | 'correctMistake'
  | 'lexicalRoute';
export type LexicalErrorType =
  | 'wrongTranslation'
  | 'spelling'
  | 'wrongArticle'
  | 'blank'
  | 'completelyWrong'
  | 'missingLetter'
  | 'extraLetter'
  | 'transposition'
  | 'wrongForm'
  | 'wrongCollocation'
  | 'wrongOrder'
  | 'wrongPair'
  | 'repeatedWrongPair'
  | 'unresolvedPair'
  | 'wrongContextChoice'
  | 'semanticChoiceError'
  | 'wrongCell'
  | 'missedItem'
  | 'timeout'
  | 'falsePositive'
  | 'falseNegative';
export interface TemplateDefinition {
  id: LexicalControlTemplateId;
  category: TemplateCategory;
  allowedFormats: ControlFormat[];
  title: string;
  purpose: string;
  goal: string;
  tasks: string[];
  mechanics: string[];
  algorithm: string[];
  uiStructure: string[];
  answerRule: string;
  errorTypes: LexicalErrorType[];
  analytics: string[];
  implementationStatus: 'working' | 'contract';
}
export interface EvaluationPolicy {
  caseSensitive: boolean;
  punctuationStrict: boolean;
  requireArticle: boolean;
  tolerantSs: boolean;
  tolerantSpelling: boolean;
}
export interface EvaluationRequest {
  rawAnswer: string;
  expectedAnswer: string;
  acceptedAnswers?: string[];
  acceptedForms?: string[];
  policy: EvaluationPolicy;
  responseTimeMs?: number;
  pairMatches?: boolean;
}
export interface EvaluationResult {
  isCorrect: boolean;
  normalizedAnswer: string;
  expectedAnswer: string;
  matchedAcceptedAnswer?: string;
  errorType?: LexicalErrorType;
  score: number;
  responseTimeMs?: number;
}
export interface GradeThreshold {
  grade: 5 | 4 | 3 | 2;
  minimumPercentage: number;
}
export interface ControlSettings {
  timerEnabled: boolean;
  timerMinutes: number;
  showProgress: boolean;
  pointsEnabled: boolean;
  rewardsEnabled: boolean;
  schoolGradeEnabled: boolean;
  immediateCorrectAnswer: boolean;
  resultAfterCompletion: boolean;
  variantsEnabled: boolean;
  difficulty: 'basic' | 'high';
  gradingScale: GradeThreshold[];
}
export interface AssignmentDraft {
  id: string;
  format: ControlFormat;
  templateId: LexicalControlTemplateId | 'dictionaryDictation';
  lexicalItemIds: string[];
  generatedTasks: GeneratedTask[];
  settings: ControlSettings;
  seed: string;
  sharePath: string;
  persistence: 'localPreview';
}
export interface StudentError {
  lexicalItemId: string;
  expectedAnswer: string;
  rawAnswer: string;
  correctAnswer: string;
  errorType: LexicalErrorType;
  topicId: string;
  subtopicId: string;
}
export interface ClassResultRow {
  id: string;
  surname: string;
  name: string;
  status: 'completed' | 'inProgress' | 'notStarted';
  correct: number;
  errors: number;
  percentage: number;
  grade: 5 | 4 | 3 | 2;
  durationSeconds: number;
  problematicWords: string[];
  errorDetails: StudentError[];
}
export interface ClassAnalytics {
  completed: number;
  notCompleted: number;
  averagePercentage: number;
  averageGrade: number;
  medianPercentage: number;
  gradeDistribution: Record<string, number>;
  totalErrors: number;
  problematicWords: Array<{ word: string; count: number }>;
  commonErrorTypes: Array<{ type: LexicalErrorType; count: number }>;
  problematicSubtopics: Array<{ subtopicId: string; count: number }>;
  needsIndividualWork: string[];
}
export type NextStep =
  | 'errorCorrection'
  | 'training'
  | 'consolidation'
  | 'improvement'
  | 'lexicalSkillsDevelopment'
  | 'repeatControl'
  | 'higherDifficulty';
export interface MethodicalRecommendation {
  step: NextStep;
  title: string;
  reason: string;
  recommendedTemplateIds: LexicalControlTemplateId[];
  lexicalItemIds: string[];
}
export interface GuestSession {
  guestId: string;
  guestName: string;
  sessionId: string;
  firstVisitAt: string;
  lastVisitAt: string;
  visitCount: number;
  persistence: 'local';
}
export interface UsageStatisticsContract {
  totalVisits: number;
  uniqueVisitors: number;
  returningVisitors: number;
  guestLogins: number;
  registeredLogins: number;
  registrations: number;
  constructorOpened: number;
  lexicalSetCreated: number;
  controlCreated: number;
  controlStarted: number;
  controlCompleted: number;
  repeatCreators: number;
  dataScope: 'localDevice' | 'backendRequired';
}
export interface StudentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  surname: string;
  name: string;
  classCode?: string;
  answers: Array<{
    taskId: string;
    lexicalItemId: string;
    rawAnswer: string;
    responseTimeMs: number;
  }>;
  submittedAt: string;
  locked: boolean;
  persistence: 'backendRequired' | 'localPreview';
}
export interface VocabularyProgressEvent {
  stage:
    | 'initialControl'
    | 'correction'
    | 'training'
    | 'consolidation'
    | 'repeatControl';
  isCorrect: boolean;
  errorType?: LexicalErrorType;
  completedAt: string;
}
export interface StudentVocabularyProgress {
  studentId: string;
  lexicalItemId: string;
  events: VocabularyProgressEvent[];
  status: 'mastered' | 'needsPractice';
}
export interface StudentFeedbackOptions {
  showPercentage: boolean;
  showGrade: boolean;
  showErrorCount: boolean;
  showProblematicWords: boolean;
  showCorrectAnswers: boolean;
  showRepeatRecommendation: boolean;
  holdUntilClassCompleted: boolean;
}
export interface JournalResultRow {
  student: string;
  schoolClass: string;
  topic: string;
  subtopics: string[];
  teachingMaterialSetTitle: string;
  date: string;
  correct: number;
  errors: number;
  percentage: number;
  grade: 5 | 4 | 3 | 2;
  points: number;
  durationSeconds: number;
  exportStatus: 'copyReady' | 'backendRequired';
}

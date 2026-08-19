import type {
  ControlSettings,
  GradeThreshold,
  LexicalErrorType,
} from '../lexical-control/lexical-control.types';
import type {
  GeneratedTask,
  GeneratedTaskType,
} from '../tasks/answer-key.types';
import type { VocabularyItem } from '../vocabulary/vocabulary.types';
export type RunnableTemplate =
  | 'lexicalSprint'
  | 'digitalBingo'
  | 'findPair'
  | 'buildWord'
  | 'dictationRuDe'
  | 'dictationDeRu';
export interface RuntimeAssignment {
  id: string;
  teacherId: string;
  classId: string | null;
  studentIds: string[];
  controlFormat: 'game' | 'gameExercise' | 'dictation';
  template: RunnableTemplate;
  title: string;
  lexicalItems: VocabularyItem[];
  tasks: GeneratedTask[];
  settings: ControlSettings;
  seed: string;
  taskCount: number;
  status: 'draft' | 'published';
  previewCompleted: boolean;
  createdAt: string;
  deadline: string | null;
  attemptPolicy?: 'oneAttempt' | 'teacherAllowsRetry' | 'unlimitedTraining';
}
export interface RuntimeAnswer {
  taskId: string;
  lexicalItemId: string;
  rawAnswer: string;
  expectedAnswer: string;
  correct: boolean;
  errorType?: LexicalErrorType;
}
export interface RuntimeResult {
  id: string;
  attemptId?: string;
  studentId: string;
  assignmentId: string;
  classId: string;
  surname: string;
  name: string;
  correct: number;
  errors: number;
  percentage: number;
  grade: 5 | 4 | 3 | 2;
  durationSeconds: number;
  problematicWords: string[];
  answers: RuntimeAnswer[];
  errorAnswers?: RuntimeAnswer[];
  submittedAt: string;
  startedAt: string;
  completedAt: string;
  problemLexicalItemIds: string[];
  status: 'submitted' | 'checked' | 'remediationAssigned';
  teacherComment?: string;
  gradingScale: GradeThreshold[];
  deviceMode: 'remote' | 'teacherDevice';
}
export type PlayerMode = 'preview' | 'student' | 'teacherDevice';
export const taskTypeForTemplate = (
  template: RunnableTemplate,
): GeneratedTaskType =>
  template === 'digitalBingo'
    ? 'digital-bingo'
    : template === 'findPair'
      ? 'find-pair'
      : template === 'buildWord'
        ? 'build-word'
        : template === 'dictationDeRu'
          ? 'de-ru'
          : 'ru-de';

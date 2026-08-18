import type { AnswerStatus, ErrorCategory } from '../tasks/answer.types';

export interface TaskResult {
  taskId: string;
  vocabularyItemIds: string[];
  status: AnswerStatus;
  score: number;
  maxScore: number;
  errorCategories: ErrorCategory[];
}

export interface StudentResult {
  schemaVersion: 1;
  id: string;
  sessionId: string;
  variantId: string;
  attemptId: string;
  participantCode: string;
  score: number;
  maxScore: number;
  percentage: number;
  grade?: string;
  correctCount: number;
  partiallyCorrectCount: number;
  incorrectCount: number;
  durationMs: number;
  taskResults: TaskResult[];
  completedAt: string;
}

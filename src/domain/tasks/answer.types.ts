export type StudentAnswer =
  | { kind: 'text'; value: string }
  | { kind: 'choice'; choiceIds: string[] }
  | { kind: 'matching'; pairs: Array<{ leftId: string; rightId: string }> };

export type AnswerStatus = 'correct' | 'partiallyCorrect' | 'incorrect';
export type ErrorCategory =
  | 'spelling'
  | 'article'
  | 'umlaut'
  | 'yo'
  | 'punctuation'
  | 'translation'
  | 'matching'
  | 'unknown';

export interface AnswerRecord {
  taskId: string;
  answer: StudentAnswer;
  answeredAt: string;
  attemptNumber: number;
  durationMs: number;
  status?: AnswerStatus;
  awardedScore?: number;
  errorCategories?: ErrorCategory[];
}

export type GeneratedTaskType =
  | 'ru-de'
  | 'de-ru'
  | 'image-word'
  | 'audio-word'
  | 'multiple-choice'
  | 'find-pair'
  | 'digital-bingo'
  | 'build-word'
  | 'missing-letters'
  | 'word-in-context'
  | 'true-false'
  | 'correct-mistake';
export interface NormalizationRules {
  trim: boolean;
  unicode: 'NFC';
  collapseWhitespace: boolean;
  caseSensitive: boolean;
  punctuationSensitive: boolean;
  normalizeGermanQuotes: boolean;
}
export interface ScoringRule {
  kind: 'exact' | 'all-pairs' | 'all-positions';
  maxScore: number;
  partialCredit: boolean;
}
export interface AnswerKey {
  taskId: string;
  lexicalItemId: string;
  templateId: GeneratedTaskType;
  prompt: string;
  expectedAnswer: string;
  acceptedAnswers: string[];
  acceptedForms: string[];
  correctOptionId: string | null;
  pairMap: Record<string, string> | null;
  bingoPromptMap: Record<string, string> | null;
  missingPositions: number[] | null;
  normalizationRules: NormalizationRules;
  scoringRule: ScoringRule;
  articleRequired: boolean;
  caseSensitive: boolean;
  punctuationSensitive: boolean;
}
export interface GeneratedTask {
  id: string;
  type: GeneratedTaskType;
  lexicalItemId: string;
  prompt: string;
  optionIds: string[];
  answerKey: AnswerKey;
}

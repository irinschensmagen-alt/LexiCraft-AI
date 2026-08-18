import type { ErrorCategory } from '../tasks/answer.types';

export interface VocabularyAnalytics {
  vocabularyItemId: string;
  attempts: number;
  correct: number;
  accuracyPercentage: number;
  errorCategories: Partial<Record<ErrorCategory, number>>;
}

export interface AnalyticsReport {
  sessionId: string;
  participantCount: number;
  averagePercentage: number;
  medianPercentage: number;
  distribution: Record<string, number>;
  vocabulary: VocabularyAnalytics[];
  difficultVocabularyIds: string[];
  generatedAt: string;
}

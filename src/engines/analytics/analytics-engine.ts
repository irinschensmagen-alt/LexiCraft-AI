import type { AnalyticsReport } from '../../domain/analytics/analytics.types';
import type { StudentResult } from '../../domain/assessment/result.types';

/** Sprint 1 contract. Aggregation and error training are implemented in Sprint 9. */
export interface AnalyticsEngine {
  buildReport(sessionId: string, results: StudentResult[]): AnalyticsReport;
  selectErrorTrainingVocabulary(report: AnalyticsReport): string[];
}

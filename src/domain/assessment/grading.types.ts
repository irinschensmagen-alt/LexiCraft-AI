export interface GradeBoundary {
  minimumPercentage: number;
  grade: string;
}

export interface GradingPolicy {
  resultMode: 'none' | 'points' | 'percentage' | 'grade';
  gradeBoundaries: GradeBoundary[];
  rounding: 'floor' | 'round' | 'ceil';
  allowPartialCredit: boolean;
}

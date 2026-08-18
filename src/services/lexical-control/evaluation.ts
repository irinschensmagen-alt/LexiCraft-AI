import type {
  EvaluationPolicy,
  EvaluationRequest,
  EvaluationResult,
  GradeThreshold,
  LexicalErrorType,
} from '../../domain/lexical-control/lexical-control.types';

export const DEFAULT_GRADING_SCALE: GradeThreshold[] = [
  { grade: 5, minimumPercentage: 95 },
  { grade: 4, minimumPercentage: 80 },
  { grade: 3, minimumPercentage: 60 },
  { grade: 2, minimumPercentage: 0 },
];
const articles = ['der', 'die', 'das'];
export function normalizeAnswer(value: string, policy: EvaluationPolicy) {
  let result = value.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!policy.caseSensitive) result = result.toLocaleLowerCase('de');
  if (!policy.punctuationStrict) result = result.replace(/[.,!?;:]+$/g, '');
  if (policy.tolerantSs) result = result.replace(/ß/g, 'ss');
  return result;
}
function withoutArticle(value: string) {
  const [first, ...rest] = value.split(' ');
  return articles.includes(first ?? '') ? rest.join(' ') : value;
}
function editKind(actual: string, expected: string): LexicalErrorType {
  if (!actual) return 'blank';
  if (actual.length + 1 === expected.length) return 'missingLetter';
  if (actual.length === expected.length + 1) return 'extraLetter';
  if (actual.length === expected.length) {
    for (let i = 0; i < actual.length - 1; i += 1) {
      if (
        actual[i] === expected[i + 1] &&
        actual[i + 1] === expected[i] &&
        actual.slice(0, i) === expected.slice(0, i) &&
        actual.slice(i + 2) === expected.slice(i + 2)
      )
        return 'transposition';
    }
  }
  return 'spelling';
}
export function evaluateAnswer(request: EvaluationRequest): EvaluationResult {
  const normalized = normalizeAnswer(request.rawAnswer, request.policy);
  const expected = normalizeAnswer(request.expectedAnswer, request.policy);
  const accepted = [
    request.expectedAnswer,
    ...(request.acceptedAnswers ?? []),
    ...(request.acceptedForms ?? []),
  ].map((item) => normalizeAnswer(item, request.policy));
  if (request.pairMatches === false)
    return {
      isCorrect: false,
      normalizedAnswer: normalized,
      expectedAnswer: request.expectedAnswer,
      errorType: 'wrongPair',
      score: 0,
      ...(request.responseTimeMs === undefined
        ? {}
        : { responseTimeMs: request.responseTimeMs }),
    };
  let matched = accepted.find((item) => item === normalized);
  if (!request.policy.requireArticle)
    matched = accepted.find(
      (item) => withoutArticle(item) === withoutArticle(normalized),
    );
  if (matched)
    return {
      isCorrect: true,
      normalizedAnswer: normalized,
      expectedAnswer: request.expectedAnswer,
      matchedAcceptedAnswer: matched,
      score: 1,
      ...(request.responseTimeMs === undefined
        ? {}
        : { responseTimeMs: request.responseTimeMs }),
    };
  const expectedArticle = articles.find((article) =>
    expected.startsWith(`${article} `),
  );
  const actualArticle = articles.find((article) =>
    normalized.startsWith(`${article} `),
  );
  const errorType: LexicalErrorType =
    request.policy.requireArticle &&
    expectedArticle !== actualArticle &&
    withoutArticle(expected) === withoutArticle(normalized)
      ? 'wrongArticle'
      : editKind(normalized, expected);
  return {
    isCorrect: false,
    normalizedAnswer: normalized,
    expectedAnswer: request.expectedAnswer,
    errorType,
    score:
      request.policy.tolerantSpelling &&
      ['spelling', 'missingLetter', 'extraLetter', 'transposition'].includes(
        errorType,
      )
        ? 0.5
        : 0,
    ...(request.responseTimeMs === undefined
      ? {}
      : { responseTimeMs: request.responseTimeMs }),
  };
}
export function calculatePercentage(score: number, maxScore: number) {
  return maxScore <= 0 ? 0 : Math.round((score / maxScore) * 100);
}
export function calculateSchoolGrade(
  percentage: number,
  scale: GradeThreshold[] = DEFAULT_GRADING_SCALE,
): 5 | 4 | 3 | 2 {
  return (
    [...scale]
      .sort((a, b) => b.minimumPercentage - a.minimumPercentage)
      .find((item) => percentage >= item.minimumPercentage)?.grade ?? 2
  );
}

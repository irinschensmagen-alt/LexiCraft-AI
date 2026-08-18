import { describe, expect, it } from 'vitest';
import { DEMO_CLASS_RESULTS } from '../data/control/classroom-demo';
import { TEMPLATE_LIBRARY } from '../data/control/template-library';
import { seededShuffle } from '../engines/variant/seeded-random';
import {
  buildClassAnalytics,
  buildVocabularyProgress,
  createRemediationLexicalSet,
  recommendNextStep,
} from '../services/lexical-control/analytics';
import {
  calculateSchoolGrade,
  DEFAULT_GRADING_SCALE,
  evaluateAnswer,
} from '../services/lexical-control/evaluation';
const policy = {
  caseSensitive: false,
  punctuationStrict: false,
  requireArticle: true,
  tolerantSs: false,
  tolerantSpelling: false,
};

describe('V4 control library and deterministic evaluation', () => {
  it('defines five control and five correction templates with complete contracts', () => {
    expect(
      TEMPLATE_LIBRARY.filter((item) => item.category === 'control'),
    ).toHaveLength(5);
    expect(
      TEMPLATE_LIBRARY.filter((item) => item.category === 'correction'),
    ).toHaveLength(5);
    expect(
      TEMPLATE_LIBRARY.every(
        (item) =>
          item.goal &&
          item.tasks.length &&
          item.mechanics.length &&
          item.algorithm.length &&
          item.uiStructure.length &&
          item.answerRule &&
          item.errorTypes.length &&
          item.analytics.length,
      ),
    ).toBe(true);
  });
  it('checks strict answers, accepted answers and accepted forms', () => {
    expect(
      evaluateAnswer({
        rawAnswer: '  DER APFEL! ',
        expectedAnswer: 'der Apfel',
        policy,
      }).isCorrect,
    ).toBe(true);
    expect(
      evaluateAnswer({
        rawAnswer: 'Äpfel',
        expectedAnswer: 'der Apfel',
        acceptedForms: ['Äpfel'],
        policy,
      }).isCorrect,
    ).toBe(true);
    expect(
      evaluateAnswer({
        rawAnswer: 'Apfelsine',
        expectedAnswer: 'die Orange',
        acceptedAnswers: ['Apfelsine'],
        policy,
      }).isCorrect,
    ).toBe(true);
  });
  it('classifies blank, wrong article, spelling and pair errors', () => {
    expect(
      evaluateAnswer({ rawAnswer: '', expectedAnswer: 'der Bruder', policy })
        .errorType,
    ).toBe('blank');
    expect(
      evaluateAnswer({
        rawAnswer: 'die Bruder',
        expectedAnswer: 'der Bruder',
        policy,
      }).errorType,
    ).toBe('wrongArticle');
    expect(
      evaluateAnswer({ rawAnswer: 'Bruderx', expectedAnswer: 'Bruder', policy })
        .errorType,
    ).toBe('extraLetter');
    expect(
      evaluateAnswer({
        rawAnswer: 'x',
        expectedAnswer: 'x',
        pairMatches: false,
        policy,
      }).errorType,
    ).toBe('wrongPair');
  });
  it.each([
    [100, 5],
    [95, 5],
    [94, 4],
    [80, 4],
    [79, 3],
    [60, 3],
    [59, 2],
    [0, 2],
  ] as const)('grades %i percent as %i', (percentage, grade) =>
    expect(calculateSchoolGrade(percentage, DEFAULT_GRADING_SCALE)).toBe(grade),
  );
  it('creates stable variants from assignment plus student seed', () => {
    const input = ['a', 'b', 'c', 'd'];
    expect(seededShuffle(input, 'assignment-1:student-1')).toEqual(
      seededShuffle(input, 'assignment-1:student-1'),
    );
    expect(seededShuffle(input, 'assignment-1:student-1')).not.toEqual(
      seededShuffle(input, 'assignment-1:student-2'),
    );
  });
  it('builds class analytics, recommendation and remediation set', () => {
    const analytics = buildClassAnalytics(DEMO_CLASS_RESULTS);
    expect(analytics.completed).toBe(3);
    expect(analytics.notCompleted).toBe(1);
    expect(analytics.totalErrors).toBeGreaterThan(0);
    expect(
      recommendNextStep(DEMO_CLASS_RESULTS).recommendedTemplateIds.length,
    ).toBeGreaterThan(0);
    expect(createRemediationLexicalSet(DEMO_CLASS_RESULTS)).toContain(
      'de-first-017',
    );
  });
  it('tracks correction history through repeat control', () => {
    const progress = buildVocabularyProgress('student-1', 'de-first-019', [
      {
        stage: 'initialControl',
        isCorrect: false,
        errorType: 'spelling',
        completedAt: '2026-01-01',
      },
      { stage: 'training', isCorrect: true, completedAt: '2026-01-02' },
      { stage: 'repeatControl', isCorrect: true, completedAt: '2026-01-03' },
    ]);
    expect(progress.status).toBe('mastered');
    expect(progress.events).toHaveLength(3);
  });
});

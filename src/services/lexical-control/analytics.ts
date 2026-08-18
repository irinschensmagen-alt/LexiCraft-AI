import type {
  ClassAnalytics,
  ClassResultRow,
  LexicalControlTemplateId,
  LexicalErrorType,
  MethodicalRecommendation,
  StudentVocabularyProgress,
  VocabularyProgressEvent,
} from '../../domain/lexical-control/lexical-control.types';

const countBy = <T extends string>(values: T[]) =>
  Object.entries(
    values.reduce<Record<string, number>>(
      (acc, value) => ({ ...acc, [value]: (acc[value] ?? 0) + 1 }),
      {},
    ),
  ).sort((a, b) => b[1] - a[1]);
export function buildClassAnalytics(rows: ClassResultRow[]): ClassAnalytics {
  const completed = rows.filter((row) => row.status === 'completed');
  const percentages = completed
    .map((row) => row.percentage)
    .sort((a, b) => a - b);
  const middle = Math.floor(percentages.length / 2);
  const median =
    percentages.length === 0
      ? 0
      : percentages.length % 2
        ? percentages[middle]!
        : Math.round(
            ((percentages[middle - 1] ?? 0) + (percentages[middle] ?? 0)) / 2,
          );
  const errors = completed.flatMap((row) => row.errorDetails);
  return {
    completed: completed.length,
    notCompleted: rows.length - completed.length,
    averagePercentage: completed.length
      ? Math.round(
          completed.reduce((sum, row) => sum + row.percentage, 0) /
            completed.length,
        )
      : 0,
    averageGrade: completed.length
      ? Number(
          (
            completed.reduce((sum, row) => sum + row.grade, 0) /
            completed.length
          ).toFixed(1),
        )
      : 0,
    medianPercentage: median,
    gradeDistribution: Object.fromEntries(
      countBy(completed.map((row) => String(row.grade))),
    ),
    totalErrors: errors.length,
    problematicWords: countBy(errors.map((item) => item.correctAnswer))
      .slice(0, 5)
      .map(([word, count]) => ({ word, count })),
    commonErrorTypes: countBy(errors.map((item) => item.errorType))
      .slice(0, 5)
      .map(([type, count]) => ({ type: type as LexicalErrorType, count })),
    problematicSubtopics: countBy(errors.map((item) => item.subtopicId))
      .slice(0, 5)
      .map(([subtopicId, count]) => ({ subtopicId, count })),
    needsIndividualWork: completed
      .filter((row) => row.percentage < 60)
      .map((row) => row.id),
  };
}
const templateByError: Partial<
  Record<LexicalErrorType, LexicalControlTemplateId[]>
> = {
  spelling: ['buildWord', 'missingLetters', 'correctMistake'],
  missingLetter: ['missingLetters', 'buildWord'],
  extraLetter: ['missingLetters', 'correctMistake'],
  transposition: ['buildWord', 'correctMistake'],
  wrongArticle: ['correctMistake', 'lexicalSprint', 'findPair'],
  wrongTranslation: ['tripleConnection', 'findPair', 'trueFalseDetector'],
  wrongPair: ['tripleConnection', 'findPair'],
  wrongContextChoice: ['wordInContext', 'lexicalRoute'],
};
export function recommendNextStep(
  rows: ClassResultRow[],
): MethodicalRecommendation {
  const analytics = buildClassAnalytics(rows);
  const dominant = analytics.commonErrorTypes[0]?.type;
  const ids = [
    ...new Set(
      rows.flatMap((row) =>
        row.errorDetails.map((error) => error.lexicalItemId),
      ),
    ),
  ];
  if (analytics.averagePercentage >= 95)
    return {
      step: 'higherDifficulty',
      title: 'Переход к высокому уровню сложности',
      reason: 'Класс уверенно освоил выбранную лексику.',
      recommendedTemplateIds: ['wordInContext', 'lexicalRoute'],
      lexicalItemIds: ids,
    };
  if (analytics.averagePercentage >= 80)
    return {
      step: 'consolidation',
      title: 'Закрепление',
      reason: 'Результат устойчивый, но отдельные единицы требуют закрепления.',
      recommendedTemplateIds: dominant
        ? (templateByError[dominant] ?? ['lexicalRoute'])
        : ['lexicalRoute'],
      lexicalItemIds: ids,
    };
  return {
    step: 'errorCorrection',
    title: 'Коррекция ошибок',
    reason: dominant
      ? `Преобладающий тип ошибки: ${dominant}.`
      : 'Есть лексика, требующая повторной отработки.',
    recommendedTemplateIds: dominant
      ? (templateByError[dominant] ?? ['correctMistake'])
      : ['correctMistake'],
    lexicalItemIds: ids,
  };
}
export function createRemediationLexicalSet(
  rows: ClassResultRow[],
  mode: 'all' | 'frequent' | 'student' = 'all',
) {
  const ids = rows.flatMap((row) =>
    row.errorDetails.map((error) => error.lexicalItemId),
  );
  if (mode === 'frequent') {
    const counts = countBy(ids);
    return counts.filter(([, count]) => count > 1).map(([id]) => id);
  }
  return [...new Set(ids)];
}
export function buildVocabularyProgress(
  studentId: string,
  lexicalItemId: string,
  events: VocabularyProgressEvent[],
): StudentVocabularyProgress {
  const repeat = [...events]
    .reverse()
    .find((event) => event.stage === 'repeatControl');
  return {
    studentId,
    lexicalItemId,
    events,
    status: repeat?.isCorrect ? 'mastered' : 'needsPractice',
  };
}

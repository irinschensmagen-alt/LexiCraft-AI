import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ControlSettings } from '../domain/lexical-control/lexical-control.types';
import type {
  RunnableTemplate,
  RuntimeAssignment,
} from '../domain/runtime/runtime.types';
import type { VocabularyItem } from '../domain/vocabulary/vocabulary.types';
import { AssignmentPlayer } from '../features/runtime/AssignmentPlayer';
import { answerKeyGenerator } from '../services/answer-key-generator';
import { saveClass } from '../services/classroom-repository';
import { DEFAULT_GRADING_SCALE } from '../services/lexical-control/evaluation';
import {
  getAssignment,
  getStudentResults,
  publishAssignment,
  saveAssignment,
} from '../services/runtime-repository';

const settings: ControlSettings = {
  timerEnabled: true,
  timerMinutes: 10,
  showProgress: true,
  pointsEnabled: true,
  rewardsEnabled: true,
  schoolGradeEnabled: true,
  immediateCorrectAnswer: false,
  resultAfterCompletion: true,
  variantsEnabled: true,
  difficulty: 'basic',
  gradingScale: DEFAULT_GRADING_SCALE,
};

const items = Array.from(
  { length: 10 },
  (_, index) =>
    ({
      id: `real-word-${index}`,
      language: 'de',
      educationContexts: ['school'],
      languageProgramTrack: 'de_second_foreign',
      cefrLevels: ['A1'],
      schoolGrades: [5],
      topicId: 'familie',
      lexicalUnitType: 'word',
      lemma: index === 0 ? 'Apfel' : `Wort${index}`,
      displayForm: index === 0 ? 'der Apfel' : `Wort${index}`,
      canonicalForm: index === 0 ? 'der Apfel' : `Wort${index}`,
      acceptedAnswers: index === 0 ? ['der Apfel'] : [`Wort${index}`],
      acceptedForms: [],
      translationsRu: index === 0 ? ['яблоко', 'плод'] : [`слово ${index}`],
      partOfSpeech: index === 0 ? 'noun' : 'other',
      difficulty: 1,
      lexicalComplexity: 'basic',
      tags: [],
      methodicalTags: [],
      teachingMaterialSetIds: [],
      sourceType: 'userMaterial',
      sourceId: 'acceptance-source',
      sourceStatus: 'userProvided',
      sourceRefs: [],
      audioRefs: [],
      imageRefs: [],
      licenseInfo: 'user material',
      contentRightsStatus: 'userOwned',
      active: true,
      languageData: {
        kind: 'german',
        ...(index === 0 ? { article: 'der' as const } : {}),
      },
    }) satisfies VocabularyItem,
);

function assignment(
  template: RunnableTemplate,
  status: 'draft' | 'published' = 'draft',
) {
  const taskType =
    template === 'digitalBingo'
      ? 'digital-bingo'
      : template === 'findPair'
        ? 'find-pair'
        : template === 'buildWord'
          ? 'build-word'
          : template === 'dictationDeRu'
            ? 'de-ru'
            : 'ru-de';
  const selected =
    template === 'digitalBingo' ? items.slice(0, 9) : items.slice(0, 3);
  return {
    id: `acceptance-${template}`,
    teacherId: 'local-teacher',
    classId: null,
    studentIds: [],
    controlFormat:
      template === 'dictationRuDe' || template === 'dictationDeRu'
        ? 'dictation'
        : template === 'findPair' || template === 'buildWord'
          ? 'gameExercise'
          : 'game',
    template,
    title: template,
    lexicalItems: selected,
    tasks: answerKeyGenerator.generateSet(selected, taskType),
    settings,
    seed: `seed-${template}`,
    taskCount: selected.length,
    status,
    previewCompleted: status === 'published',
    createdAt: '2026-08-17T00:00:00.000Z',
    deadline: null,
  } satisfies RuntimeAssignment;
}

describe('runnable control assignments', () => {
  beforeEach(() => localStorage.clear());

  it('creates strict automatic RU/DE keys including articles and accepted translations', () => {
    const ruDe = answerKeyGenerator.generate(items[0]!, 'ru-de');
    const deRu = answerKeyGenerator.generate(items[0]!, 'de-ru');
    expect(ruDe.answerKey.expectedAnswer).toBe('der Apfel');
    expect(ruDe.answerKey.articleRequired).toBe(true);
    expect(deRu.answerKey.expectedAnswer).toBe('яблоко');
    expect(deRu.answerKey.acceptedAnswers).toContain('плод');
    expect(deRu.answerKey.acceptedAnswers).not.toContain('der Apfel');
  });

  it('allows publication after visual preview without storing a preview result', () => {
    const draft = assignment('lexicalSprint');
    saveAssignment(draft);
    expect(publishAssignment(draft.id)).toBeNull();
    const onPublish = vi.fn();
    render(
      <AssignmentPlayer
        assignment={draft}
        mode="preview"
        onBack={vi.fn()}
        onPublish={onPublish}
      />,
    );
    expect(getStudentResults()).toHaveLength(0);
    fireEvent.click(
      screen.getByRole('button', { name: 'Подтвердить и создать ссылку' }),
    );
    expect(getAssignment(draft.id)?.previewCompleted).toBe(true);
    expect(getStudentResults()).toHaveLength(0);
    expect(onPublish).toHaveBeenCalledOnce();
  });

  it.each([
    'lexicalSprint',
    'digitalBingo',
    'findPair',
    'buildWord',
    'dictationRuDe',
    'dictationDeRu',
  ] as const)('launches %s as an actual interactive preview', (template) => {
    const view = render(
      <AssignmentPlayer
        assignment={assignment(template)}
        mode="preview"
        onBack={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Начать задание' }));
    expect(
      screen.getByRole('button', { name: 'Завершить и отправить' }),
    ).toBeEnabled();
    view.unmount();
  });

  it('stores a real student submission with percentage and grade', () => {
    saveClass({ id: 'class-5g', title: '5Г', grade: 5, createdAt: '2026-08-19T00:00:00.000Z', students: [{ id: 'student-anna', surname: 'Иванова', name: 'Анна', code: 'ANNA1234', token: 'anna-token', active: true }] });
    const published = { ...assignment('dictationRuDe', 'published'), classId: 'class-5g', studentIds: ['student-anna'] };
    saveAssignment(published);
    render(
      <AssignmentPlayer
        assignment={published}
        mode="student"
        fixedStudentId="student-anna"
        onBack={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Начать задание' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Завершить и отправить' }),
    );
    const [result] = getStudentResults();
    expect(result).toMatchObject({
      assignmentId: published.id,
      studentId: 'student-anna',
      classId: 'class-5g',
      deviceMode: 'remote',
      surname: 'Иванова',
      name: 'Анна',
      percentage: 0,
      grade: 2,
      errors: 3,
    });
  });
});

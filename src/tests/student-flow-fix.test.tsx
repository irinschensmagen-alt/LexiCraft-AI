import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app/App';
import type { RuntimeAssignment } from '../domain/runtime/runtime.types';
import type { VocabularyItem } from '../domain/vocabulary/vocabulary.types';
import { answerKeyGenerator } from '../services/answer-key-generator';
import { saveClass } from '../services/classroom-repository';
import { DEFAULT_GRADING_SCALE } from '../services/lexical-control/evaluation';
import { getStudentResults, saveAssignment } from '../services/runtime-repository';
import { userLibrary } from '../services/storage/user-library';

const word = { id: 'flow-word', language: 'de', educationContexts: ['school'], languageProgramTrack: 'de_second_foreign', cefrLevels: ['A1'], schoolGrades: [5], topicId: 'Familie', lexicalUnitType: 'word', lemma: 'Mutter', displayForm: 'die Mutter', canonicalForm: 'die Mutter', acceptedAnswers: ['die Mutter'], acceptedForms: [], translationsRu: ['мама'], partOfSpeech: 'noun', difficulty: 1, lexicalComplexity: 'basic', tags: [], methodicalTags: [], teachingMaterialSetIds: [], sourceType: 'userMaterial', sourceId: 'flow-source', sourceStatus: 'userProvided', sourceRefs: [], audioRefs: [], imageRefs: [], licenseInfo: 'user', contentRightsStatus: 'userOwned', active: true, languageData: { kind: 'german', article: 'die' } } satisfies VocabularyItem;

function sequentialAssignment(): RuntimeAssignment {
  return { id: 'assignment-sequential', teacherId: 'local-teacher', classId: 'class-5g', studentIds: ['student-1', 'student-2', 'student-3'], controlFormat: 'dictation', template: 'dictationRuDe', title: 'RU → DE', lexicalItems: [word], tasks: answerKeyGenerator.generateSet([word], 'ru-de'), settings: { timerEnabled: false, timerMinutes: 10, showProgress: true, pointsEnabled: true, rewardsEnabled: false, schoolGradeEnabled: true, immediateCorrectAnswer: false, resultAfterCompletion: true, variantsEnabled: false, difficulty: 'basic', gradingScale: DEFAULT_GRADING_SCALE }, seed: 'sequential-seed', taskCount: 1, status: 'published', previewCompleted: true, createdAt: '2026-08-19T00:00:00.000Z', deadline: null, attemptPolicy: 'oneAttempt' };
}

describe('final student flow and UI correction', () => {
  beforeEach(() => { localStorage.clear(); history.replaceState({}, '', '/'); vi.restoreAllMocks(); });

  it('saves pasted teacher lexicon and keeps stable ids after reopening storage', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Добавить свою лексику' }));
    const list = Array.from({ length: 10 }, (_, index) => `Wort${index} — слово ${index}`).join('\n');
    fireEvent.change(screen.getByPlaceholderText(/der Apfel/), { target: { value: list } });
    fireEvent.click(screen.getByRole('button', { name: 'Разобрать список и показать preview' }));
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить в мою лексику' }));
    await waitFor(async () => expect((await userLibrary.getItems()).length).toBe(10));
    const firstIds = (await userLibrary.getItems()).map((item) => item.id);
    expect(screen.getByRole('status')).toHaveTextContent('Сохранено: 10 лексических единиц');
    expect((await userLibrary.getItems()).map((item) => item.id)).toEqual(firstIds);
  }, 20_000);

  it('saves one word with a separate article and keeps it after reload', async () => {
    const view = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Добавить свою лексику' }));
    fireEvent.change(screen.getByPlaceholderText('der Apfel — яблоко'), { target: { value: 'die Straße — улица' } });
    fireEvent.click(screen.getByRole('button', { name: 'Проверить слово' }));
    const saveButton = screen.getByRole('button', { name: 'Сохранить в мою лексику' });
    const style = getComputedStyle(saveButton);
    expect(style.color).not.toBe(style.backgroundColor);
    expect(style.fontSize).not.toBe('0px');
    expect(style.opacity).not.toBe('0');
    fireEvent.click(saveButton);
    await waitFor(async () => expect(await userLibrary.getItems()).toEqual(expect.arrayContaining([expect.objectContaining({ german: 'Straße', article: 'die', russian: 'улица', importStatus: 'verified' })])));
    expect(screen.getByRole('status')).toHaveTextContent('Сохранено: 1 лексическая единица');
    view.unmount();
    render(<App />);
    await waitFor(async () => expect((await userLibrary.getItems()).some((item) => item.german === 'Straße' && item.article === 'die')).toBe(true));
  }, 20_000);

  it('saves arbitrary lexicon even when the localStorage mirror is corrupted', async () => {
    localStorage.setItem('lexicraft:user-lexicon:v1', '{broken');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Добавить свою лексику' }));
    fireEvent.change(screen.getByPlaceholderText(/der Apfel/), { target: { value: 'ja — да' } });
    fireEvent.click(screen.getByRole('button', { name: 'Проверить слово' }));
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить в мою лексику' }));
    await waitFor(async () => expect(await userLibrary.getItems()).toEqual(expect.arrayContaining([expect.objectContaining({ german: 'ja', russian: 'да' })])));
    expect(screen.getByRole('status')).toHaveTextContent('Сохранено: 1 лексическая единица');
  });

  it('keeps an unreadable selected PDF in My Sources', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Добавить свою лексику' }));
    const dialog = screen.getByRole('dialog', { name: 'Добавить свою лексику' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Загрузить документ' }));
    const file = new File(['not a valid pdf'], 'Germaniya. Fakti.pdf', { type: 'application/pdf' });
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
    expect(await screen.findByText(/Файл выбран:/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Загрузить' }));
    await waitFor(async () => expect((await userLibrary.getSources()).some((source) => source.originalFileName === file.name)).toBe(true));
    expect(screen.getByRole('status')).toHaveTextContent('Файл сохранён');
  }, 20_000);

  it('saves an unsupported file and reports the parsing limitation', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Добавить свою лексику' }));
    const dialog = screen.getByRole('dialog', { name: 'Добавить свою лексику' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Загрузить документ' }));
    const file = new File(['binary user document'], 'teacher-material.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
    fireEvent.click(await screen.findByRole('button', { name: 'Загрузить' }));
    await waitFor(async () => expect((await userLibrary.getSources()).some((source) => source.originalFileName === file.name)).toBe(true));
    expect(screen.getByRole('status')).toHaveTextContent('сохранён как источник');
  }, 20_000);

  it('stores three isolated teacher-device attempts for three concrete students', async () => {
    saveClass({ id: 'class-5g', title: '5Г', grade: 5, createdAt: '2026-08-19T00:00:00.000Z', students: [1, 2, 3].map((index) => ({ id: `student-${index}`, surname: ['Иванов', 'Петрова', 'Сидоров'][index - 1]!, name: ['Иван', 'Анна', 'Максим'][index - 1]!, code: `CODE000${index}`, token: `token-${index}`, active: true })) });
    saveAssignment(sequentialAssignment());
    history.replaceState({}, '', '/teacher/assignment/assignment-sequential');
    render(<App />);
    for (const surname of ['Иванов', 'Петрова', 'Сидоров']) {
      const row = screen.getByText(new RegExp(surname)).closest('li')!;
      fireEvent.click(row.querySelector('button:last-child')!);
      fireEvent.click(screen.getByRole('button', { name: 'Начать задание' }));
      fireEvent.click(screen.getByRole('button', { name: 'Завершить и отправить' }));
      fireEvent.click(screen.getByRole('button', { name: 'Выбрать следующего ученика' }));
    }
    const results = getStudentResults();
    expect(results).toHaveLength(3);
    expect(new Set(results.map((result) => result.studentId))).toEqual(new Set(['student-1', 'student-2', 'student-3']));
    expect(results.every((result) => result.classId === 'class-5g' && result.deviceMode === 'teacherDevice')).toBe(true);
  }, 20_000);

  it('does not render unnamed active buttons', () => {
    render(<App />);
    for (const button of document.querySelectorAll('button:not([disabled])')) expect((button.textContent || button.getAttribute('aria-label') || button.getAttribute('title') || '').trim()).not.toBe('');
  });

  it('opens and closes the instruction modal by button, Escape and overlay', () => {
    render(<App />);
    const open = screen.getByRole('button', { name: /Инструкция/ });
    fireEvent.click(open);
    expect(screen.getByRole('dialog', { name: 'Как работать в LexiCraft AI' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Как работать в LexiCraft AI' })).not.toBeInTheDocument();
    fireEvent.click(open);
    fireEvent.mouseDown(document.querySelector('.modal-overlay')!);
    expect(screen.queryByRole('dialog', { name: 'Как работать в LexiCraft AI' })).not.toBeInTheDocument();
  });

  it('never exposes the lexical pencil in student mode', () => {
    saveClass({ id: 'class-5g', title: '5Г', grade: 5, createdAt: '2026-08-19T00:00:00.000Z', students: [{ id: 'student-1', surname: 'Иванов', name: 'Иван', code: 'CODE0001', token: 'token-1', active: true }] });
    saveAssignment({ ...sequentialAssignment(), studentIds: ['student-1'] });
    history.replaceState({}, '', '/student/assignment/assignment-sequential?student=token-1');
    render(<App />);
    expect(screen.queryByText('✏️')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Начать задание' }));
    expect(screen.queryByText('✏️')).not.toBeInTheDocument();
  });
});

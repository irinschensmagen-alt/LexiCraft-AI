import { useId, useMemo, useState } from 'react';
import type {
  ControlFormat,
  ControlSettings,
} from '../../domain/lexical-control/lexical-control.types';
import type {
  RunnableTemplate,
  RuntimeAssignment,
} from '../../domain/runtime/runtime.types';
import { answerKeyGenerator } from '../../services/answer-key-generator';
import { getClasses } from '../../services/classroom-repository';
import { DEFAULT_GRADING_SCALE } from '../../services/lexical-control/evaluation';
import { saveAssignment } from '../../services/runtime-repository';
import type { LexicalSelectionSnapshot } from '../vocabulary/LexicalSelection';
import {
  applyLexicalCorrection,
  correctionFromItem,
  saveLexicalCorrection,
} from '../../services/lexical-corrections';

const formats: Array<{
  id: ControlFormat;
  title: string;
  description: string;
}> = [
  {
    id: 'game',
    title: 'Игра',
    description: 'Лексический спринт или цифровой бинго.',
  },
  {
    id: 'gameExercise',
    title: 'Игровое упражнение',
    description: 'Найди пару или собери слово.',
  },
  {
    id: 'dictionaryDictation',
    title: 'Словарный диктант',
    description: 'Прямая проверка RU → DE или DE → RU.',
  },
];
const templates: Record<
  ControlFormat,
  Array<{ id: RunnableTemplate; title: string; description: string }>
> = {
  game: [
    {
      id: 'lexicalSprint',
      title: 'Лексический спринт',
      description: 'По одному заданию RU → DE и DE → RU.',
    },
    {
      id: 'digitalBingo',
      title: 'Цифровой бинго',
      description: 'Seeded-сетка 3×3 и девять подсказок.',
    },
  ],
  gameExercise: [
    {
      id: 'findPair',
      title: 'Найди пару',
      description: 'Две перемешанные колонки DE ↔ RU.',
    },
    {
      id: 'buildWord',
      title: 'Собери слово',
      description: 'Перевод и перемешанные буквы немецкого слова.',
    },
  ],
  dictionaryDictation: [
    {
      id: 'dictationRuDe',
      title: 'RU → DE',
      description: 'Введите немецкую единицу по русскому переводу.',
    },
    {
      id: 'dictationDeRu',
      title: 'DE → RU',
      description: 'Введите подтверждённый русский перевод.',
    },
  ],
};
const defaultSettings: ControlSettings = {
  timerEnabled: false,
  timerMinutes: 10,
  showProgress: true,
  pointsEnabled: true,
  rewardsEnabled: false,
  schoolGradeEnabled: true,
  immediateCorrectAnswer: false,
  resultAfterCompletion: true,
  variantsEnabled: true,
  difficulty: 'basic',
  gradingScale: DEFAULT_GRADING_SCALE,
};
export function ControlConstructor({
  selection,
  onBack,
  onPreview,
  currentAssignment,
}: {
  selection: LexicalSelectionSnapshot;
  onBack: () => void;
  onPreview: (assignment: RuntimeAssignment) => void;
  currentAssignment: RuntimeAssignment | null;
}) {
  const generatedId = `assignment-${useId().replace(/[^a-z0-9]/gi, '')}`;
  const initialFormat = currentAssignment
    ? ((Object.entries(templates).find(([, entries]) =>
        entries.some((entry) => entry.id === currentAssignment.template),
      )?.[0] as ControlFormat | undefined) ?? 'game')
    : 'game';
  const [format, setFormat] = useState<ControlFormat>(initialFormat),
    [template, setTemplate] = useState<RunnableTemplate>(
      currentAssignment?.template ?? 'lexicalSprint',
    ),
    [settings, setSettings] = useState(
      currentAssignment?.settings ?? defaultSettings,
    ),
    [taskCount, setTaskCount] = useState(
      currentAssignment?.taskCount ??
        Math.min(10, selection.selectedItems.length),
    ),
    [classId, setClassId] = useState(currentAssignment?.classId ?? '');
  const [workingItems, setWorkingItems] = useState(() =>
    selection.selectedItems.map(applyLexicalCorrection),
  );
  const [translationOpen, setTranslationOpen] = useState(false);
  const [translationDrafts, setTranslationDrafts] = useState<Record<string, string>>({});
  const classes = getClasses();
  const selectedItems = useMemo(() => workingItems.filter((item) => item.active), [workingItems]);
  const requiresTranslation = template !== 'buildWord';
  const missingTranslation = selectedItems.filter((item) => !item.translationsRu.length);
  const controlEligibleItems = selectedItems.filter(
    (item) => !requiresTranslation || item.translationsRu.length > 0,
  );
  const max =
    template === 'digitalBingo' ? 9 : Math.min(20, controlEligibleItems.length);
  const canPreview =
    controlEligibleItems.length > 0 &&
    (template !== 'digitalBingo' || controlEligibleItems.length >= 9);
  function chooseFormat(value: ControlFormat) {
    setFormat(value);
    setTemplate(templates[value][0]!.id);
    setTaskCount(
      Math.min(
        value === 'game' && templates[value][0]!.id === 'digitalBingo' ? 9 : 10,
        selectedItems.length,
      ),
    );
  }
  function createRuntime() {
    const id = currentAssignment?.id ?? generatedId;
    const count =
      template === 'digitalBingo' ? 9 : Math.max(1, Math.min(taskCount, max));
    const vocabulary = controlEligibleItems.slice(0, count);
    const tasks =
      template === 'lexicalSprint'
        ? vocabulary.map((item, index) =>
            answerKeyGenerator.generate(
              item,
              index % 2 ? 'de-ru' : 'ru-de',
              index,
              vocabulary,
            ),
          )
        : answerKeyGenerator.generateSet(
            vocabulary,
            template === 'digitalBingo'
              ? 'digital-bingo'
              : template === 'findPair'
                ? 'find-pair'
                : template === 'buildWord'
                  ? 'build-word'
                  : template === 'dictationDeRu'
                    ? 'de-ru'
                    : 'ru-de',
          );
    const title = templates[format].find((item) => item.id === template)!.title;
    const assignment: RuntimeAssignment = {
      id,
      teacherId: 'local-teacher',
      classId: classId || null,
      studentIds:
        classes
          .find((entry) => entry.id === classId)
          ?.students.map((student) => student.id) ?? [],
      controlFormat: format === 'dictionaryDictation' ? 'dictation' : format,
      template,
      title,
      lexicalItems: vocabulary,
      tasks,
      settings,
      seed: `${id}-${settings.variantsEnabled ? 'variant-a' : 'fixed'}`,
      taskCount: count,
      status: 'draft',
      previewCompleted: false,
      createdAt: new Date().toISOString(),
      deadline: null,
      attemptPolicy: format === 'gameExercise' ? 'teacherAllowsRetry' : 'oneAttempt',
    };
    saveAssignment(assignment);
    onPreview(assignment);
  }
  function saveTranslations() {
    const updated = workingItems.map((item) => {
      const translation = translationDrafts[item.id]?.trim();
      if (!translation) return item;
      const article = item.languageData.kind === 'german' ? item.languageData.article ?? null : null;
      const german = article ? item.displayForm.replace(new RegExp(`^${article}\\s+`, 'i'), '') : item.displayForm;
      saveLexicalCorrection(
        correctionFromItem(item, {
          german,
          article,
          translationsRu: translation.split(';').map((value) => value.trim()).filter(Boolean),
          partOfSpeech: item.partOfSpeech,
          topicId: item.topicId,
          subtopic: item.subtopic ?? null,
          excluded: false,
        }),
      );
      return applyLexicalCorrection(item);
    });
    setWorkingItems(updated);
    setTranslationOpen(false);
  }
  return (
    <section className="control-screen">
      <button className="back-button" type="button" onClick={onBack}>
        ← Вернуться к лексике
      </button>
      <div className="step-title">
        <span>2</span>
        <div>
          <h1>Настройки и обязательный предпросмотр</h1>
          <p>
            Выбрано {selection.selectedItems.length}; с подтверждённым
            переводом: {selectedItems.filter((item) => item.translationsRu.length).length}; без перевода: {missingTranslation.length}.
          </p>
        </div>
      </div>
      <div className="format-grid">
        {formats.map((item) => (
          <button
            type="button"
            key={item.id}
            className={format === item.id ? 'selected' : ''}
            onClick={() => chooseFormat(item.id)}
          >
            <strong>{item.title}</strong>
            <span>{item.description}</span>
          </button>
        ))}
      </div>
      <h2>Реально запускаемые шаблоны</h2>
      <div className="template-grid runnable-grid">
        {templates[format].map((item) => (
          <button
            type="button"
            key={item.id}
            className={template === item.id ? 'selected' : ''}
            onClick={() => {
              setTemplate(item.id);
              setTaskCount(
                Math.min(
                  item.id === 'digitalBingo' ? 9 : 10,
                  selectedItems.length,
                ),
              );
            }}
          >
            <span className="template-kind">Работает</span>
            <strong>{item.title}</strong>
            <span>{item.description}</span>
            <small>Запустить через Preview</small>
          </button>
        ))}
      </div>
      <details className="settings-card">
        <summary>Другие шаблоны</summary>
        <div className="template-grid">
          {[
            'Слово в контексте',
            'Верю — не верю',
            'Пропавшие буквы',
            'Тройная связь',
            'Исправь ошибку',
            'Лексический маршрут',
          ].map((title) => (
            <button key={title} type="button" disabled title="В разработке">
              <strong>{title}</strong>
              <span>В разработке</span>
            </button>
          ))}
        </div>
      </details>
      <div className="constructor-columns">
        <section className="settings-card">
          <h2>Объём и параметры</h2>
          <label className="field">
            <span>Назначить классу</span>
            <select
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
            >
              <option value="">Без класса · ссылка</option>
              {classes.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.title} · {entry.students.length} учеников
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Количество заданий</span>
            <input
              type="number"
              min={1}
              max={max}
              value={template === 'digitalBingo' ? 9 : taskCount}
              disabled={template === 'digitalBingo'}
              onChange={(e) => setTaskCount(Number(e.target.value))}
            />
          </label>
          <label className="field">
            <span>Сложность</span>
            <select
              value={settings.difficulty}
              onChange={(e) =>
                setSettings((old) => ({
                  ...old,
                  difficulty: e.target.value as 'basic' | 'high',
                }))
              }
            >
              <option value="basic">Базовая</option>
              <option value="high">Высокая</option>
            </select>
          </label>
          <div className="setting-checks">
            {(
              [
                ['timerEnabled', 'Таймер'],
                ['showProgress', 'Прогресс'],
                ['pointsEnabled', 'Баллы'],
                ['rewardsEnabled', 'Награды'],
                ['variantsEnabled', 'Seeded-варианты'],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(e) =>
                    setSettings((old) => ({ ...old, [key]: e.target.checked }))
                  }
                />
                {label}
              </label>
            ))}
          </div>
        </section>
        <section className="settings-card">
          <h2>Шкала оценки</h2>
          {settings.gradingScale.map((entry) => (
            <label className="grade-input" key={entry.grade}>
              <strong>{entry.grade}</strong>
              <span>от</span>
              <input
                type="number"
                value={entry.minimumPercentage}
                onChange={(e) =>
                  setSettings((old) => ({
                    ...old,
                    gradingScale: old.gradingScale.map((item) =>
                      item.grade === entry.grade
                        ? { ...item, minimumPercentage: Number(e.target.value) }
                        : item,
                    ),
                  }))
                }
              />
              <span>%</span>
            </label>
          ))}
        </section>
      </div>
      {!canPreview && (
        <section className="notice translation-blocker">
          <p>{requiresTranslation ? `Для ${missingTranslation.length} выбранных слов отсутствует подтверждённый перевод.` : `Для шаблона доступно ${controlEligibleItems.length} слов.`}</p>
          <div className="modal-actions">
            {requiresTranslation && missingTranslation.length > 0 && <button type="button" onClick={() => setTranslationOpen(true)}>✏️ Добавить переводы</button>}
            <button type="button" onClick={() => { setFormat('gameExercise'); setTemplate('buildWord'); setTaskCount(Math.min(10, selectedItems.length)); }}>Использовать другой шаблон</button>
            <button type="button" onClick={onBack}>Вернуться к лексике</button>
          </div>
          {template === 'digitalBingo' && controlEligibleItems.length < 9 && <small>Для бинго нужно 9 совместимых единиц; доступно {controlEligibleItems.length}.</small>}
        </section>
      )}
      <div className="preview-gate">
        <button
          className="primary-action"
          type="button"
          disabled={!canPreview}
          onClick={createRuntime}
        >
          Предпросмотр
        </button>
        <p>
          Ученическая ссылка появится после просмотра и подтверждения учителем. Полное прохождение Preview необязательно.
        </p>
      </div>
      {translationOpen && <div className="modal-backdrop" role="presentation" onMouseDown={() => setTranslationOpen(false)}><section className="lexicon-modal wide-modal" role="dialog" aria-modal="true" aria-labelledby="translation-title" onMouseDown={(event) => event.stopPropagation()}><div className="panel-title"><h2 id="translation-title">Добавить переводы</h2><button type="button" aria-label="Закрыть" onClick={() => setTranslationOpen(false)}>×</button></div><div className="table-scroll"><table><thead><tr><th>Немецкий</th><th>Перевод</th><th>Статус</th></tr></thead><tbody>{missingTranslation.map((item) => <tr key={item.id}><td>{item.displayForm}</td><td><input aria-label={`Перевод: ${item.displayForm}`} value={translationDrafts[item.id] ?? ''} onChange={(event) => setTranslationDrafts((current) => ({ ...current, [item.id]: event.target.value }))} /></td><td>{translationDrafts[item.id]?.trim() ? 'Готово' : 'Без перевода'}</td></tr>)}</tbody></table></div><div className="modal-actions"><button type="button" onClick={() => setTranslationOpen(false)}>Вернуться</button><button className="primary-action" type="button" disabled={!missingTranslation.some((item) => translationDrafts[item.id]?.trim())} onClick={saveTranslations}>Сохранить переводы</button></div></section></div>}
    </section>
  );
}

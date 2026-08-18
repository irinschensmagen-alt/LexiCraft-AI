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
  const classes = getClasses();
  const selectedItems = useMemo(
    () =>
      selection.selectedItems.filter(
        (item) => item.active && item.translationsRu.length > 0,
      ),
    [selection.selectedItems],
  );
  const max =
    template === 'digitalBingo' ? 9 : Math.min(20, selectedItems.length);
  const canPreview =
    selectedItems.length > 0 &&
    (template !== 'digitalBingo' || selectedItems.length >= 9);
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
    const vocabulary = selectedItems.slice(0, count);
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
    };
    saveAssignment(assignment);
    onPreview(assignment);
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
            переводом: {selectedItems.length}.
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
        <p className="notice">
          Для запуска нужны переводы в источнике
          {template === 'digitalBingo' ? ' и минимум 9 единиц' : ''}.
        </p>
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
          Ученическая ссылка появится только после полного завершения Preview.
        </p>
      </div>
    </section>
  );
}

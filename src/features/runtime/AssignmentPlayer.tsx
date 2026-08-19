import { useEffect, useState } from 'react';
import type {
  RuntimeAnswer,
  RuntimeAssignment,
  PlayerMode,
} from '../../domain/runtime/runtime.types';
import { taskTypeForTemplate } from '../../domain/runtime/runtime.types';
import { seededShuffle } from '../../engines/variant/seeded-random';
import { getStudent, getStudentClass } from '../../services/classroom-repository';
import {
  calculatePercentage,
  calculateSchoolGrade,
  evaluateAnswer,
} from '../../services/lexical-control/evaluation';
import {
  markPreviewComplete,
  saveAssignment,
  saveStudentResult,
  getStudentResults,
} from '../../services/runtime-repository';
import { answerKeyGenerator } from '../../services/answer-key-generator';
import { LexicalEditor } from '../vocabulary/LexicalEditor';

export function AssignmentPlayer({
  assignment: initialAssignment,
  mode,
  onBack,
  onPublish,
  fixedStudentId,
  onStudentComplete,
}: {
  assignment: RuntimeAssignment;
  mode: PlayerMode;
  onBack: () => void;
  onPublish?: () => void;
  fixedStudentId?: string;
  onStudentComplete?: () => void;
}) {
  const [assignment, setAssignment] = useState(initialAssignment),
    [editing, setEditing] = useState<(typeof initialAssignment.lexicalItems)[number] | null>(null),
    [started, setStarted] = useState(false),
    [finished, setFinished] = useState(false),
    [index, setIndex] = useState(0),
    [input, setInput] = useState(''),
    [answers, setAnswers] = useState<RuntimeAnswer[]>([]),
    [feedback, setFeedback] = useState<RuntimeAnswer | null>(null),
    [startedAt, setStartedAt] = useState(Date.now()),
    [elapsed, setElapsed] = useState(0),
    [surname, setSurname] = useState(''),
    [name, setName] = useState(''),
    [studentId, setStudentId] = useState(fixedStudentId ?? ''),
    [studentCode, setStudentCode] = useState(''),
    [identityError, setIdentityError] = useState('');
  const fixedStudent = fixedStudentId ? getStudent(fixedStudentId) : null;
  const assignedClass = assignment.studentIds[0] ? getStudentClass(assignment.studentIds[0]) : null;
  const alreadySubmitted = Boolean(studentId && getStudentResults().some((result) => result.assignmentId === assignment.id && result.studentId === studentId));
  const tasks = assignment.tasks;
  const current = tasks[index];
  function confirmAndPublish() {
    markPreviewComplete(assignment.id);
    onPublish?.();
  }
  function savePreviewLexicalItem(updatedItem: (typeof assignment.lexicalItems)[number]) {
    const lexicalItems = assignment.lexicalItems.map((item) => item.id === updatedItem.id ? updatedItem : item);
    const tasks = assignment.template === 'lexicalSprint'
      ? lexicalItems.map((item, taskIndex) => answerKeyGenerator.generate(item, taskIndex % 2 ? 'de-ru' : 'ru-de', taskIndex, lexicalItems))
      : answerKeyGenerator.generateSet(lexicalItems, taskTypeForTemplate(assignment.template));
    const updated = { ...assignment, lexicalItems, tasks, taskCount: lexicalItems.length };
    saveAssignment(updated);
    setAssignment(updated);
    setFeedback(null);
  }
  useEffect(() => {
    if (!started || finished) return;
    const timer = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAt) / 1000)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [started, finished, startedAt]);
  function start() {
    if (mode !== 'preview' && !studentId) return;
    setStarted(true);
    setStartedAt(Date.now());
  }
  function record(
    raw: string,
    correct: boolean,
    expected: string,
    errorType?: RuntimeAnswer['errorType'],
  ) {
    if (!current) return;
    const answer: RuntimeAnswer = {
      taskId: current.id,
      lexicalItemId: current.lexicalItemId,
      rawAnswer: raw,
      expectedAnswer: expected,
      correct,
      ...(errorType ? { errorType } : {}),
    };
    setAnswers((old) => [...old, answer]);
    setFeedback(answer);
  }
  function checkText(raw = input) {
    if (!current) return;
    const key = current.answerKey;
    const result = evaluateAnswer({
      rawAnswer: raw,
      expectedAnswer: key.expectedAnswer,
      acceptedAnswers: key.acceptedAnswers,
      acceptedForms: key.acceptedForms,
      policy: {
        caseSensitive: key.caseSensitive,
        punctuationStrict: key.punctuationSensitive,
        requireArticle: key.articleRequired,
        tolerantSs: false,
        tolerantSpelling: false,
      },
    });
    record(raw, result.isCorrect, key.expectedAnswer, result.errorType);
  }
  function next() {
    setFeedback(null);
    setInput('');
    if (index + 1 >= tasks.length) complete();
    else setIndex((value) => value + 1);
  }
  function complete(extra: RuntimeAnswer[] = []) {
    const all = [...answers, ...extra];
    setAnswers(all);
    setFinished(true);
    if (mode === 'preview') {
      markPreviewComplete(assignment.id);
      return;
    }
    const correct = all.filter((answer) => answer.correct).length,
      percentage = calculatePercentage(correct, all.length),
      grade = calculateSchoolGrade(
        percentage,
        assignment.settings.gradingScale,
      );
    const attemptId = `attempt-${assignment.id}-${Date.now()}`;
    const student = getStudent(studentId);
    const schoolClass = getStudentClass(studentId);
    if (!student || !schoolClass || schoolClass.id !== assignment.classId) return;
    saveStudentResult({
      id: `result-${assignment.id}-${Date.now()}`,
      attemptId,
      studentId,
      assignmentId: assignment.id,
      classId: schoolClass.id,
      surname: student.surname,
      name: student.name,
      correct,
      errors: all.length - correct,
      percentage,
      grade,
      durationSeconds: Math.max(1, Math.floor((Date.now() - startedAt) / 1000)),
      problematicWords: all
        .filter((answer) => !answer.correct)
        .map((answer) => answer.expectedAnswer),
      answers: all,
      errorAnswers: all.filter((answer) => !answer.correct),
      submittedAt: new Date().toISOString(),
      startedAt: new Date(startedAt).toISOString(),
      completedAt: new Date().toISOString(),
      problemLexicalItemIds: all
        .filter((answer) => !answer.correct)
        .map((answer) => answer.lexicalItemId),
      status: 'checked',
      gradingScale: assignment.settings.gradingScale,
      deviceMode: mode === 'teacherDevice' ? 'teacherDevice' : 'remote',
    });
  }
  if (!started)
    return (
      <main className="player-shell">
        <section className="player-card">
          <span className="mode-badge">
            {mode === 'preview' ? 'Предпросмотр учителя' : mode === 'teacherDevice' ? 'Выполнение на устройстве учителя' : 'Работа ученика'}
          </span>
          <h1>{assignment.title}</h1>
          {mode !== 'preview' && assignedClass && <p><strong>Класс: {assignedClass.title}</strong></p>}
          <p>
            {tasks.length} заданий · сложность:{' '}
            {assignment.settings.difficulty === 'high' ? 'высокая' : 'базовая'}
          </p>
          <dl className="assignment-summary">
            <div>
              <dt>Формат</dt>
              <dd>{assignment.controlFormat}</dd>
            </div>
            <div>
              <dt>Тема</dt>
              <dd>{assignment.lexicalItems[0]?.topicId ?? 'Без темы'}</dd>
            </div>
            <div>
              <dt>Статус</dt>
              <dd>
                {assignment.status === 'published' ? 'Опубликовано' : 'Preview'}
              </dd>
            </div>
          </dl>
          {fixedStudent && <div className="student-identity"><strong>{fixedStudent.surname} {fixedStudent.name}</strong><span>{getStudentClass(fixedStudent.id)?.title}</span></div>}
          {mode === 'student' && !fixedStudent && assignment.studentIds.length > 0 && <div className="student-code-entry"><label className="field"><span>Персональный код ученика</span><input value={studentCode} onChange={(event) => setStudentCode(event.target.value.toUpperCase())} /></label><button type="button" onClick={() => { const found = assignment.studentIds.map(getStudent).find((entry) => entry?.code.toUpperCase() === studentCode.trim().toUpperCase()); if (!found) { setIdentityError('Код не найден в списке этого задания.'); return; } setStudentId(found.id); setSurname(found.surname); setName(found.name); setIdentityError(''); }}>Подтвердить код</button>{identityError && <p role="alert">{identityError}</p>}{studentId && <p>Ученик подтверждён: {surname} {name}</p>}</div>}
          {mode === 'student' && assignment.studentIds.length === 0 && <p className="notice">Задание не назначено классу. Учитель должен выбрать класс и учеников.</p>}
          {mode !== 'preview' && alreadySubmitted && (assignment.attemptPolicy ?? 'oneAttempt') === 'oneAttempt' && <p role="alert">Работа уже сдана. Повторная попытка запрещена настройкой задания.</p>}
          <button
            className="primary-action"
            type="button"
            disabled={
              mode !== 'preview' && (!studentId || (alreadySubmitted && (assignment.attemptPolicy ?? 'oneAttempt') === 'oneAttempt'))
            }
            onClick={start}
          >
            Начать задание
          </button>
          {mode === 'preview' && <><section className="preview-lexicon"><h2>Лексика assignment</h2>{assignment.lexicalItems.map((item) => <div key={item.id}><span>{item.displayForm} — {item.translationsRu.join('; ') || 'перевод отсутствует'}</span><button type="button" title="Редактировать лексику" aria-label={`Редактировать лексику: ${item.displayForm}`} onClick={() => setEditing(item)}>✏️</button></div>)}</section><div className="preview-final-actions"><button type="button" onClick={onBack}>Вернуться к настройкам</button><button type="button" onClick={start}>Продолжить просмотр</button><button className="primary-action" type="button" onClick={confirmAndPublish}>Подтвердить и создать ссылку</button></div></>}
          {mode === 'teacherDevice' && <button className="back-button" type="button" onClick={() => { if (window.confirm('Вернуться к учителю? Текущие несохранённые ответы будут удалены.')) onBack(); }}>Вернуться к учителю</button>}
          {editing && <LexicalEditor item={editing} onClose={() => setEditing(null)} onSaved={savePreviewLexicalItem} />}
        </section>
      </main>
    );
  if (finished) {
    const correct = answers.filter((answer) => answer.correct).length,
      percentage = calculatePercentage(correct, answers.length),
      grade = calculateSchoolGrade(
        percentage,
        assignment.settings.gradingScale,
      );
    return (
      <main className="player-shell">
        <section className="player-card final-result">
          <span className="mode-badge">
            {mode === 'preview'
              ? 'Preview завершён — результат не сохранён'
              : 'Результат сохранён'}
          </span>
          <h1>
            {percentage}% · оценка {grade}
          </h1>
          <div className="result-numbers">
            <strong>Правильно: {correct}</strong>
            <strong>Ошибки: {answers.length - correct}</strong>
          </div>
          {answers
            .filter((answer) => !answer.correct)
            .map((answer) => (
              <p className="answer-error" key={answer.taskId}>
                Ответ: {answer.rawAnswer || '—'} · правильно:{' '}
                {answer.expectedAnswer}
              </p>
            ))}
          {mode === 'preview' ? (
            <div className="preview-final-actions">
              <button type="button" onClick={onBack}>
                Вернуться к настройкам
              </button>
              <button type="button" onClick={onBack}>
                Изменить задание
              </button>
              <button
                className="primary-action"
                type="button"
                onClick={confirmAndPublish}
              >
                Подтвердить и создать ссылку
              </button>
            </div>
          ) : mode === 'teacherDevice' ? <button type="button" onClick={onStudentComplete}>Выбрать следующего ученика</button> : <p>Работа отправлена. Эту вкладку можно закрыть.</p>}
        </section>
      </main>
    );
  }
  const progress = Math.round((index / tasks.length) * 100);
  const playerSeed =
    mode === 'preview'
      ? `${assignment.seed}:preview`
      : `${assignment.seed}:${studentId}`;
  return (
    <main className="player-shell">
      <section className="player-card">
        <header className="player-head">
          <div>
            <span className="mode-badge">
              {mode === 'preview' ? 'Preview' : mode === 'teacherDevice' ? 'Ученик · устройство учителя' : 'Ученик'}
            </span>
            <strong>
              {index + 1} / {tasks.length}
            </strong>
          </div>
          {assignment.settings.timerEnabled && (
            <time>
              {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
            </time>
          )}
        </header>
        {assignment.settings.showProgress && (
          <div className="player-progress">
            <span style={{ width: `${progress}%` }} />
          </div>
        )}
        {assignment.settings.pointsEnabled && (
          <p className="points">
            Баллы: {answers.filter((answer) => answer.correct).length}
          </p>
        )}
        {mode === 'preview' && current && <button className="pencil-button preview-pencil" type="button" title="Редактировать лексику" aria-label="Редактировать лексику в Preview" onClick={() => setEditing(assignment.lexicalItems.find((item) => item.id === current.lexicalItemId) ?? null)}>✏️</button>}
        {assignment.template === 'digitalBingo' ? (
          <Bingo
            assignment={assignment}
            index={index}
            seed={playerSeed}
            mode={mode}
            onAnswer={(raw, correct, expected) => {
              const answer: RuntimeAnswer = {
                taskId: current!.id,
                lexicalItemId: current!.lexicalItemId,
                rawAnswer: raw,
                expectedAnswer: expected,
                correct,
                ...(!correct ? { errorType: 'wrongCell' as const } : {}),
              };
              const nextAnswers = [...answers, answer];
              setAnswers(nextAnswers);
              if (index + 1 >= tasks.length) complete([answer]);
              else setIndex((value) => value + 1);
            }}
          />
        ) : assignment.template === 'findPair' ? (
          <Pairs
            assignment={assignment}
            seed={playerSeed}
            mode={mode}
            onComplete={(pairAnswers) => complete(pairAnswers)}
          />
        ) : assignment.template === 'buildWord' ? (
          <BuildWord
            assignment={assignment}
            taskIndex={index}
            seed={playerSeed}
            input={input}
            setInput={setInput}
          />
        ) : (
          <TextPrompt assignment={assignment} taskIndex={index} />
        )}{' '}
        {assignment.template !== 'digitalBingo' &&
          assignment.template !== 'findPair' && (
            <>
              <div className="answer-entry">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={Boolean(feedback)}
                  autoFocus
                />
                <button
                  type="button"
                  disabled={!input || Boolean(feedback)}
                  onClick={() => checkText()}
                >
                  {feedback ? 'Ответ принят' : 'Ответить'}
                </button>
              </div>
              {mode === 'preview' && current && (
                <details className="preview-key">
                  <summary>Показать ключ</summary>
                  <code>{current.answerKey.expectedAnswer}</code>
                  <span>
                    Артикль обязателен:{' '}
                    {current.answerKey.articleRequired ? 'да' : 'нет'}
                  </span>
                </details>
              )}
              {feedback && (
                <div
                  className={
                    feedback.correct ? 'feedback correct' : 'feedback wrong'
                  }
                >
                  <strong>{feedback.correct ? 'Верно' : 'Ошибка'}</strong>
                  {!feedback.correct && (
                    <span>Правильно: {feedback.expectedAnswer}</span>
                  )}
                  <button type="button" onClick={next}>
                    {index + 1 >= tasks.length ? 'К итогам' : 'Далее'}
                  </button>
                </div>
              )}
            </>
          )}{' '}
        {assignment.template !== 'findPair' && (
          <button
            className="finish-submit"
            type="button"
            onClick={() => {
              const unanswered = tasks.slice(answers.length).map((task) => ({
                taskId: task.id,
                lexicalItemId: task.lexicalItemId,
                rawAnswer: '',
                expectedAnswer: task.answerKey.expectedAnswer,
                correct: false,
                errorType: 'blank' as const,
              }));
              complete(unanswered);
            }}
          >
            Завершить и отправить
          </button>
        )}
        {assignment.settings.rewardsEnabled && (
          <p className="reward">Награда за завершение: ⭐</p>
        )}
        {editing && <LexicalEditor item={editing} onClose={() => setEditing(null)} onSaved={savePreviewLexicalItem} />}
      </section>
    </main>
  );
}
function TextPrompt({
  assignment,
  taskIndex,
}: {
  assignment: RuntimeAssignment;
  taskIndex: number;
}) {
  const task = assignment.tasks[taskIndex]!;
  return (
    <section className="task-prompt">
      <small>
        {assignment.template === 'dictationDeRu'
          ? 'DE → RU'
          : assignment.template === 'lexicalSprint'
            ? task.type === 'de-ru'
              ? 'DE → RU'
              : 'RU → DE'
            : 'Соберите немецкое слово'}
      </small>
      <h2>{task.prompt}</h2>
    </section>
  );
}
function BuildWord({
  assignment,
  taskIndex,
  seed,
  input,
  setInput,
}: {
  assignment: RuntimeAssignment;
  taskIndex: number;
  seed: string;
  input: string;
  setInput: (value: string) => void;
}) {
  const task = assignment.tasks[taskIndex]!,
    letters = seededShuffle(
      [...task.answerKey.expectedAnswer],
      `${seed}-${task.id}`,
    );
  return (
    <section>
      <TextPrompt assignment={assignment} taskIndex={taskIndex} />
      <div className="letter-bank">
        {letters.map((letter, index) => (
          <button
            type="button"
            key={`${letter}-${index}`}
            onClick={() => setInput(input + letter)}
          >
            {letter === ' ' ? '␠' : letter}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => setInput('')}>
        Сбросить
      </button>
    </section>
  );
}
function Bingo({
  assignment,
  index,
  seed,
  mode,
  onAnswer,
}: {
  assignment: RuntimeAssignment;
  index: number;
  seed: string;
  mode: PlayerMode;
  onAnswer: (raw: string, correct: boolean, expected: string) => void;
}) {
  const grid = seededShuffle(assignment.lexicalItems.slice(0, 9), seed);
  const task = assignment.tasks[index]!;
  return (
    <section className="bingo-runtime">
      <h2>{task.prompt}</h2>
      <div className="bingo-grid">
        {grid.map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() =>
              onAnswer(
                item.id,
                item.id === task.lexicalItemId,
                task.answerKey.expectedAnswer,
              )
            }
          >
            {item.displayForm}
          </button>
        ))}
      </div>
      {mode === 'preview' && (
        <details className="preview-key">
          <summary>Показать ключ</summary>
          <code>{task.answerKey.expectedAnswer}</code>
        </details>
      )}
    </section>
  );
}
function Pairs({
  assignment,
  seed,
  mode,
  onComplete,
}: {
  assignment: RuntimeAssignment;
  seed: string;
  mode: PlayerMode;
  onComplete: (answers: RuntimeAnswer[]) => void;
}) {
  const items = assignment.lexicalItems.slice(0, assignment.taskCount);
  const left = seededShuffle(items, `${seed}-left`);
  const right = seededShuffle(items, `${seed}-right`);
  const [selectedLeft, setLeft] = useState<string | null>(null);
  const [pairs, setPairs] = useState<Record<string, string>>({});
  return (
    <section className="pairs-runtime">
      <p>Выберите немецкое слово, затем его перевод.</p>
      <div className="pair-columns">
        <div>
          {left.map((item) => (
            <button
              className={selectedLeft === item.id ? 'selected' : ''}
              type="button"
              key={item.id}
              onClick={() => setLeft(item.id)}
            >
              {item.displayForm}
            </button>
          ))}
        </div>
        <div>
          {right.map((item) => (
            <button
              type="button"
              disabled={!selectedLeft}
              key={item.id}
              onClick={() => {
                if (selectedLeft) {
                  setPairs((old) => ({ ...old, [selectedLeft]: item.id }));
                  setLeft(null);
                }
              }}
            >
              {item.translationsRu[0]}
            </button>
          ))}
        </div>
      </div>
      <p>
        Соединено: {Object.keys(pairs).length}/{items.length}
      </p>
      {mode === 'preview' && (
        <details className="preview-key">
          <summary>Показать все ключи</summary>
          {items.map((item) => (
            <code key={item.id}>
              {item.displayForm} — {item.translationsRu[0]}
            </code>
          ))}
        </details>
      )}
      <button
        className="finish-submit"
        type="button"
        onClick={() =>
          onComplete(
            items.map((item, index) => ({
              taskId: assignment.tasks[index]!.id,
              lexicalItemId: item.id,
              rawAnswer: pairs[item.id] ?? '',
              expectedAnswer: item.translationsRu[0] ?? '',
              correct: pairs[item.id] === item.id,
              ...(pairs[item.id] === item.id
                ? {}
                : { errorType: 'wrongPair' as const }),
            })),
          )
        }
      >
        Завершить и отправить
      </button>
    </section>
  );
}

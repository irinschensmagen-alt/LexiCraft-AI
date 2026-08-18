import { useEffect, useMemo, useState } from 'react';
import type { RuntimeResult } from '../../domain/runtime/runtime.types';
import {
  getStudentResults,
  updateStudentResult,
} from '../../services/runtime-repository';
export function TeacherResults({
  onRemediation,
}: {
  onRemediation: (ids: string[]) => void;
}) {
  const [results, setResults] = useState<RuntimeResult[]>(getStudentResults),
    [query, setQuery] = useState(''),
    [selectedId, setSelectedId] = useState<string | null>(null),
    [comment, setComment] = useState('');
  useEffect(() => {
    const update = () => setResults(getStudentResults());
    addEventListener('lexicraft:results', update);
    return () => removeEventListener('lexicraft:results', update);
  }, []);
  const rows = useMemo(
    () =>
      results.filter((row) =>
        `${row.surname} ${row.name}`
          .toLocaleLowerCase('ru')
          .includes(query.toLocaleLowerCase('ru')),
      ),
    [results, query],
  );
  const completed = results.length,
    average = completed
      ? Math.round(
          results.reduce((sum, row) => sum + row.percentage, 0) / completed,
        )
      : 0,
    errors = results.reduce((sum, row) => sum + row.errors, 0);
  const problemIds = [
    ...new Set(
      results.flatMap((row) =>
        row.answers
          .filter((answer) => !answer.correct)
          .map((answer) => answer.lexicalItemId),
      ),
    ),
  ];
  return (
    <section className="results-screen">
      <div className="step-title">
        <span>3</span>
        <div>
          <h1>Результаты класса</h1>
          <p>
            Только реальные отправки учеников с опубликованных assignments.
            Preview сюда не записывается.
          </p>
        </div>
      </div>
      <div className="analytics-grid">
        <Metric label="Выполнили" value={String(completed)} />
        <Metric label="Средний результат" value={`${average}%`} />
        <Metric label="Всего ошибок" value={String(errors)} />
      </div>
      <section className="class-table-card">
        <div className="table-toolbar">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск ученика"
          />
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Фамилия</th>
                <th>Имя</th>
                <th>Статус</th>
                <th>Правильно</th>
                <th>Ошибки</th>
                <th>%</th>
                <th>Оценка</th>
                <th>Время</th>
                <th>Проблемные слова</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="clickable-row"
                  onClick={() => {
                    setSelectedId(row.id);
                    setComment(row.teacherComment ?? '');
                  }}
                >
                  <td>{row.surname}</td>
                  <td>{row.name}</td>
                  <td>
                    <span className="row-status">Выполнено</span>
                  </td>
                  <td>{row.correct}</td>
                  <td>{row.errors}</td>
                  <td>{row.percentage}%</td>
                  <td>
                    <strong>{row.grade}</strong>
                  </td>
                  <td>
                    {Math.floor(row.durationSeconds / 60)}:
                    {String(row.durationSeconds % 60).padStart(2, '0')}
                  </td>
                  <td>{row.problematicWords.join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <div className="empty-state">
              <strong>
                Добавьте класс и учеников, чтобы здесь появились реальные
                результаты.
              </strong>
              <span>
                Завершите работу по ученической ссылке — результат появится
                здесь.
              </span>
            </div>
          )}
        </div>
      </section>
      {selectedId &&
        (() => {
          const result = results.find((entry) => entry.id === selectedId);
          if (!result) return null;
          return (
            <section className="student-result-card">
              <div className="panel-title">
                <h2>
                  Карточка ученика: {result.surname} {result.name}
                </h2>
                <button
                  type="button"
                  aria-label="Закрыть карточку"
                  onClick={() => setSelectedId(null)}
                >
                  ×
                </button>
              </div>
              <p>
                {result.percentage}% · оценка {result.grade} ·{' '}
                {result.durationSeconds} сек.
              </p>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Задание</th>
                      <th>Ответ</th>
                      <th>Правильный ответ</th>
                      <th>Результат</th>
                      <th>Тип ошибки</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.answers.map((answer) => (
                      <tr key={answer.taskId}>
                        <td>{answer.taskId}</td>
                        <td>{answer.rawAnswer || '—'}</td>
                        <td>{answer.expectedAnswer}</td>
                        <td>{answer.correct ? 'Верно' : 'Ошибка'}</td>
                        <td>{errorLabel(answer.errorType)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <label className="field">
                <span>Комментарий учителя</span>
                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  rows={4}
                />
              </label>
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() =>
                    updateStudentResult(result.id, { teacherComment: comment })
                  }
                >
                  Отправить комментарий
                </button>
                <button type="button" disabled title="Требует online backend">
                  Назначить повторный контроль · В разработке
                </button>
              </div>
            </section>
          );
        })()}
      <section className="recommendation-card">
        <small>Методический навигатор</small>
        <h2>Рекомендуемый следующий шаг</h2>
        <strong>{errors ? 'Коррекция ошибок' : 'Ожидание результатов'}</strong>
        <p>
          {errors
            ? 'Создайте работу по реально проблемным словам.'
            : 'Рекомендация появится после ученических отправок.'}
        </p>
      </section>
      <section className="remediation-card">
        <div>
          <h2>Работа над ошибками</h2>
          <p>Используются только ошибки реальных отправок.</p>
        </div>
        <button
          className="primary-action"
          disabled={!problemIds.length}
          type="button"
          onClick={() => onRemediation(problemIds)}
        >
          Создать работу по ошибкам
        </button>
        <button disabled={!problemIds.length} type="button" onClick={() => onRemediation(problemIds)}>Создать тренировку</button>
        <button disabled={!problemIds.length} type="button" onClick={() => onRemediation(problemIds)}>Повторный контроль</button>
      </section>
    </section>
  );
}
function errorLabel(value: RuntimeResult['answers'][number]['errorType']) {
  const labels: Record<string, string> = {
    spelling: 'Орфографическая ошибка',
    wrongArticle: 'Неверный артикль',
    wrongTranslation: 'Неверный перевод',
    missingLetter: 'Пропущена буква',
    extraLetter: 'Лишняя буква',
    transposition: 'Перестановка букв',
    wrongForm: 'Неверная форма',
    wrongPair: 'Неверная пара',
    blank: 'Нет ответа',
    completelyWrong: 'Полностью неверный ответ',
    wrongCell: 'Неверная ячейка',
  };
  return value ? (labels[value] ?? value) : '—';
}
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

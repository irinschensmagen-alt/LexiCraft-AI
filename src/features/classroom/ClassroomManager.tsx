import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import type { SchoolClass } from '../../domain/classroom/classroom.types';
import {
  getClasses,
  deleteClass,
  parseStudents,
  saveClass,
} from '../../services/classroom-repository';

export function ClassroomManager() {
  const [classes, setClasses] = useState<SchoolClass[]>(getClasses);
  const [title, setTitle] = useState('');
  const [grade, setGrade] = useState(5);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [list, setList] = useState('');
  useEffect(() => {
    const update = () => setClasses(getClasses());
    addEventListener('lexicraft:classes', update);
    return () => removeEventListener('lexicraft:classes', update);
  }, []);
  const active = classes.find((value) => value.id === activeId) ?? null;
  function addClass() {
    if (!title.trim()) return;
    const value = saveClass({
      id: `class-${Date.now().toString(36)}`,
      title: title.trim(),
      grade,
      students: [],
      createdAt: new Date().toISOString(),
    });
    setClasses(getClasses());
    setActiveId(value.id);
    setTitle('');
  }
  function addStudents(text = list) {
    if (!active) return;
    const students = parseStudents(text);
    saveClass({ ...active, students: [...active.students, ...students] });
    setClasses(getClasses());
    setList('');
  }
  async function upload(file: File | null) {
    if (!file) return;
    if (/\.xlsx?$/i.test(file.name)) {
      const book = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const sheet = book.Sheets[book.SheetNames[0] ?? ''];
      if (!sheet) return;
      const rows = XLSX.utils.sheet_to_json<Array<string>>(sheet, {
        header: 1,
      });
      addStudents(rows.map((row) => row.slice(0, 4).join(';')).join('\n'));
    } else addStudents(await file.text());
  }
  function renameActive() {
    if (!active) return;
    const next = window.prompt('Название класса', active.title)?.trim();
    if (next) saveClass({ ...active, title: next });
  }
  function removeActive() {
    if (!active || !window.confirm(`Удалить класс «${active.title}» и его список учеников?`)) return;
    deleteClass(active.id);
    setActiveId(null);
  }
  function editStudent(studentId: string) {
    if (!active) return;
    const student = active.students.find((entry) => entry.id === studentId);
    if (!student) return;
    const value = window.prompt('Фамилия; Имя; Отчество; Email', `${student.surname}; ${student.name}; ${student.patronymic ?? ''}; ${student.email ?? ''}`);
    if (!value) return;
    const [parsed] = parseStudents(value);
    if (!parsed) return;
    saveClass({ ...active, students: active.students.map((entry) => entry.id === studentId ? { ...parsed, id: student.id, code: student.code } : entry) });
  }
  function removeStudent(studentId: string) {
    if (!active || !window.confirm('Удалить ученика из класса?')) return;
    saveClass({ ...active, students: active.students.filter((entry) => entry.id !== studentId) });
  }
  function resetStudentCode(studentId: string) {
    if (!active || !window.confirm('Сбросить персональный код ученика? Старый код перестанет подходить для новых входов.')) return;
    const token = Array.from(crypto.getRandomValues(new Uint8Array(18)), (value) => value.toString(16).padStart(2, '0')).join('');
    const code = token.slice(-8).toUpperCase();
    saveClass({ ...active, students: active.students.map((student) => student.id === studentId ? { ...student, token, code } : student) });
  }
  return (
    <section className="results-screen">
      <div className="step-title">
        <span>4</span>
        <div>
          <h1>Классы и ученики</h1>
          <p>
            Только реальные добавленные учителем данные. Email необязателен.
          </p>
        </div>
      </div>
      <p className="notice">Локальный демонстрационный режим. Данные доступны только в этом браузере. Для работы с других устройств необходим backend.</p>
      <details className="settings-card teacher-guide" open><summary>Как работать с учениками</summary><h3>Вариант 1: удалённо</h3><ol><li>Создайте класс и добавьте учеников.</li><li>Создайте задание и назначьте его классу.</li><li>После Preview скопируйте индивидуальные ссылки или передайте общую ссылку и персональные коды.</li><li>Результаты появятся в разделе «Результаты и ошибки» только в online-версии с backend; local demo работает в одном браузере.</li></ol><h3>Вариант 2: по очереди на компьютере учителя</h3><ol><li>Опубликуйте назначенное классу задание.</li><li>Нажмите «Начать на этом устройстве» напротив ученика.</li><li>После отправки выберите следующего ученика.</li></ol></details>
      <section className="settings-card">
        <h2>Добавить класс</h2>
        <label className="field">
          <span>Название класса</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="5А"
          />
        </label>
        <label className="field">
          <span>Класс обучения</span>
          <select
            value={grade}
            onChange={(event) => setGrade(Number(event.target.value))}
          >
            {Array.from({ length: 10 }, (_, index) => (
              <option key={index + 2} value={index + 2}>
                {index + 2} класс
              </option>
            ))}
          </select>
        </label>
        <button type="button" disabled={!title.trim()} onClick={addClass}>
          Добавить класс
        </button>
      </section>
      <div className="classroom-grid">
        <aside>
          {classes.map((value) => (
            <button
              className={activeId === value.id ? 'selected' : ''}
              type="button"
              key={value.id}
              onClick={() => setActiveId(value.id)}
            >
              {value.title} · {value.students.length}
            </button>
          ))}
        </aside>
        {active ? (
          <section className="settings-card">
            <h2>{active.title}: добавить учеников</h2>
            <div className="modal-actions"><button type="button" onClick={renameActive}>Изменить класс</button><button type="button" onClick={removeActive}>Удалить класс</button></div>
            <p>Одна строка: Фамилия; Имя; Отчество; Email</p>
            <textarea
              rows={7}
              value={list}
              onChange={(event) => setList(event.target.value)}
            />
            <div className="modal-actions">
              <button
                type="button"
                disabled={!list.trim()}
                onClick={() => addStudents()}
              >
                Добавить учеников
              </button>
              <label className="file-button">
                Загрузить учеников
                <input
                  type="file"
                  accept=".txt,.csv,.tsv,.xlsx,.xls"
                  onChange={(event) =>
                    void upload(event.target.files?.[0] ?? null)
                  }
                />
              </label>
            </div>
            <ul>
              {active.students.map((student) => (
                <li key={student.id}>
                  <span>{student.surname} {student.name} {student.patronymic ?? ''} · код {student.code}</span>
                  <button type="button" onClick={() => editStudent(student.id)}>Изменить</button>
                  <button type="button" onClick={() => resetStudentCode(student.id)}>Сбросить код</button>
                  <button type="button" onClick={() => removeStudent(student.id)}>Удалить</button>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <div className="empty-state">
            <strong>Добавьте или выберите класс</strong>
          </div>
        )}
      </div>
    </section>
  );
}

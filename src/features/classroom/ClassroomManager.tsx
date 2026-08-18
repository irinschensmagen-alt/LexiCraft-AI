import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import type { SchoolClass } from '../../domain/classroom/classroom.types';
import {
  getClasses,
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
            {Array.from({ length: 11 }, (_, index) => (
              <option key={index + 1} value={index + 1}>
                {index + 1} класс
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
                  {student.surname} {student.name} {student.patronymic ?? ''} ·
                  код {student.code}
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

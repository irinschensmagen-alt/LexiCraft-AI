import { useEffect, useState } from 'react';
import type { RuntimeAssignment } from '../domain/runtime/runtime.types';
import { ClassroomManager } from '../features/classroom/ClassroomManager';
import { ControlConstructor } from '../features/control/ControlConstructor';
import { TeacherResults } from '../features/results/TeacherResults';
import { AssignmentPlayer } from '../features/runtime/AssignmentPlayer';
import {
  LexicalSelection,
  type LexicalSelectionSnapshot,
} from '../features/vocabulary/LexicalSelection';
import {
  getAssignment,
  getAssignments,
  publishAssignment,
} from '../services/runtime-repository';
import { BrandFooter } from '../shared/branding/BrandFooter';
import { BrandHeader } from '../shared/branding/BrandHeader';

type Screen =
  | 'lexicon'
  | 'control'
  | 'preview'
  | 'published'
  | 'results'
  | 'classroom'
  | 'student';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const routePath = () =>
  basePath && location.pathname.startsWith(basePath)
    ? location.pathname.slice(basePath.length) || '/'
    : location.pathname;
const appPath = (path: string) => `${basePath}${path}` || '/';

function readRoute(): { screen: Screen; id: string | null } {
  const path = routePath();
  const student = /^\/student\/assignment\/([^/]+)$/.exec(path);
  const preview = /^\/teacher\/preview\/([^/]+)$/.exec(path);
  const published = /^\/teacher\/assignment\/([^/]+)$/.exec(path);
  if (student) return { screen: 'student', id: student[1]! };
  if (preview) return { screen: 'preview', id: preview[1]! };
  if (published) return { screen: 'published', id: published[1]! };
  return { screen: 'lexicon', id: null };
}

function selectionFromAssignment(
  assignment: RuntimeAssignment | null,
): LexicalSelectionSnapshot | null {
  if (!assignment) return null;
  const storedTrack = assignment.lexicalItems[0]?.languageProgramTrack;
  const track =
    storedTrack === 'de_first_foreign' || storedTrack === 'de_second_foreign'
      ? storedTrack
      : 'de_second_foreign';
  return {
    track,
    grade: assignment.lexicalItems[0]?.schoolGrades?.[0] ?? 5,
    setId: 'runtime-assignment',
    selectedIds: assignment.lexicalItems.map((item) => item.id),
    selectedItems: assignment.lexicalItems,
    topicId: assignment.lexicalItems[0]?.topicId ?? '',
    subtopicIds: [],
  };
}

export function App() {
  const initial = readRoute();
  const initialAssignment = initial.id ? getAssignment(initial.id) : null;
  const [screen, setScreen] = useState<Screen>(initial.screen);
  const [runtime, setRuntime] = useState<RuntimeAssignment | null>(
    initialAssignment,
  );
  const [selection, setSelection] = useState<LexicalSelectionSnapshot | null>(
    selectionFromAssignment(initialAssignment),
  );

  useEffect(() => {
    const listener = () => {
      const next = readRoute();
      const assignment = next.id ? getAssignment(next.id) : null;
      setScreen(next.screen);
      setRuntime(assignment);
      if (assignment) setSelection(selectionFromAssignment(assignment));
    };
    addEventListener('popstate', listener);
    return () => removeEventListener('popstate', listener);
  }, []);

  function navigate(next: Screen, path = '/') {
    history.pushState({}, '', appPath(path));
    setScreen(next);
    window.scrollTo({ top: 0 });
  }

  if (screen === 'student') {
    return runtime?.status === 'published' ? (
      <AssignmentPlayer
        assignment={runtime}
        mode="student"
        onBack={() => navigate('lexicon', '/')}
      />
    ) : (
      <main className="player-shell">
        <section className="player-card">
          <h1>Assignment не найден</h1>
          <p>
            Ссылка недействительна или учитель ещё не опубликовал эту работу на
            этом устройстве.
          </p>
        </section>
      </main>
    );
  }

  if (screen === 'preview' && runtime) {
    return (
      <AssignmentPlayer
        assignment={runtime}
        mode="preview"
        onBack={() => navigate('control', '/')}
        onPublish={() => {
          const published = publishAssignment(runtime.id);
          if (published) {
            setRuntime(published);
            navigate('published', `/teacher/assignment/${published.id}`);
          }
        }}
      />
    );
  }

  function continueToControl(value: LexicalSelectionSnapshot) {
    setSelection(value);
    setRuntime(null);
    navigate('control', '/');
  }

  return (
    <div className="app-shell">
      <BrandHeader />
      <nav className="workflow-nav" aria-label="Этапы работы">
        <button
          className={screen === 'lexicon' ? 'active' : ''}
          type="button"
          onClick={() => navigate('lexicon', '/')}
        >
          1. Лексика
        </button>
        <button
          className={
            screen === 'control' ||
            screen === 'preview' ||
            screen === 'published'
              ? 'active'
              : ''
          }
          type="button"
          disabled={!selection}
          onClick={() => navigate('control', '/')}
        >
          2. Контроль
        </button>
        <button
          className={screen === 'results' ? 'active' : ''}
          type="button"
          onClick={() => navigate('results', '/')}
        >
          3. Результаты и ошибки
        </button>
        <button
          className={screen === 'classroom' ? 'active' : ''}
          type="button"
          onClick={() => navigate('classroom', '/')}
        >
          4. Классы и ученики
        </button>
      </nav>
      <main className="workspace v4-workspace">
        {screen === 'lexicon' && (
          <LexicalSelection onContinue={continueToControl} />
        )}
        {screen === 'control' && selection && (
          <ControlConstructor
            selection={selection}
            currentAssignment={runtime}
            onBack={() => navigate('lexicon', '/')}
            onPreview={(assignment) => {
              setRuntime(assignment);
              navigate('preview', `/teacher/preview/${assignment.id}`);
            }}
          />
        )}
        {screen === 'published' && runtime && (
          <section className="control-screen published-card">
            <h1>Ссылка для учеников создана</h1>
            <p>
              Assignment опубликован после просмотра и подтверждения учителем.
            </p>
            <a
              className="student-link"
              href={appPath(`/student/assignment/${runtime.id}`)}
            >
              {location.origin}{appPath(`/student/assignment/${runtime.id}`)}
            </a>
            <div>
              <button type="button" onClick={() => navigate('control', '/')}>
                Вернуться к настройкам
              </button>
              <button type="button" onClick={() => navigate('results', '/')}>
                Открыть таблицу класса
              </button>
            </div>
          </section>
        )}
        {screen === 'results' && (
          <TeacherResults
            onRemediation={(ids) => {
              const sourceSelection =
                selection ??
                selectionFromAssignment(
                  getAssignments().find((assignment) =>
                    assignment.lexicalItems.some((item) =>
                      ids.includes(item.id),
                    ),
                  ) ?? null,
                );
              if (sourceSelection) {
                setSelection({
                  ...sourceSelection,
                  selectedIds: ids,
                  selectedItems: sourceSelection.selectedItems.filter((item) =>
                    ids.includes(item.id),
                  ),
                });
                setRuntime(null);
                navigate('control', '/');
              }
            }}
          />
        )}
        {screen === 'classroom' && <ClassroomManager />}
      </main>
      <BrandFooter />
    </div>
  );
}

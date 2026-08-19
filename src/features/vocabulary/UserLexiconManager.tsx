import { useEffect, useState } from 'react';
import { importUserFile } from '../../services/lexicon-import/browser-import';
import {
  extractPdfPages,
  inspectPdf,
  parsePageRange,
} from '../../services/lexicon-import/pdf-import';
import { parsePlainList } from '../../services/lexicon-import/parsers';
import type {
  StructuredLexicalItem,
  UserLexiconSource,
} from '../../services/lexicon-import/types';
import { userLibrary } from '../../services/storage/user-library';

export function UserLexiconManager({
  initialMode,
  onClose,
  onSaved,
}: {
  initialMode: 'paste' | 'upload' | 'sources';
  onClose: () => void;
  onSaved: (items: StructuredLexicalItem[], message: string) => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const [input, setInput] = useState('');
  const [preview, setPreview] = useState<StructuredLexicalItem[]>([]);
  const [included, setIncluded] = useState<Set<string>>(new Set());
  const [file, setFile] = useState<File | null>(null);
  const [pdfPages, setPdfPages] = useState('1');
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [sources, setSources] = useState<UserLexiconSource[]>([]);
  const [message, setMessage] = useState('');
  const [locationKind, setLocationKind] = useState<NonNullable<UserLexiconSource['locationKind']>>('pages');
  const [locationDetails, setLocationDetails] = useState('');
  const [entryKind, setEntryKind] = useState<'single' | 'list'>('single');

  useEffect(() => {
    void userLibrary.getSources().then(setSources);
  }, []);

  function showPreview(items: StructuredLexicalItem[]) {
    const normalized = items.map((item) => ({
      ...item,
      importStatus:
        item.importStatus ?? 'parsed',
    }));
    setPreview(normalized);
    setIncluded(new Set(normalized.map((item) => item.id)));
  }

  function parseText() {
    const result = parsePlainList(input, 'user', 'Вставленный список');
    showPreview(result.items);
    setMessage(
      `Разобрано: ${result.items.length}. Проверьте записи перед сохранением.`,
    );
  }

  async function chooseFile(value: File | null) {
    if (!value) return;
    setFile(value);
    setPreview([]);
    setPageCount(null);
    setMessage(`Файл выбран: ${value.name}`);
  }

  async function storeSelectedFile(value: File) {
    const now = new Date().toISOString();
    const sourceId = `source-${value.name.toLocaleLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-')}`;
    const existing = (await userLibrary.getSources()).find((source) => source.id === sourceId);
    await userLibrary.saveSource({ id: sourceId, name: existing?.name ?? value.name, originalFileName: value.name, sourceLabel: 'Пользовательский документ', grade: existing?.grade ?? null, processedPages: existing?.processedPages ?? [], extractedItemIds: existing?.extractedItemIds ?? [], createdAt: existing?.createdAt ?? now, updatedAt: now, fileBlob: value, mimeType: value.type, format: value.name.split('.').pop()?.toUpperCase() ?? '', teachingMaterial: existing?.teachingMaterial ?? null, processedTasks: existing?.processedTasks ?? [], locationKind: existing?.locationKind ?? locationKind });
    const stored = (await userLibrary.getSources()).find((source) => source.id === sourceId);
    if (!(stored?.fileBlob instanceof Blob) || stored.fileBlob.size !== value.size) {
      throw new Error('Файл не прошёл контрольную проверку после записи.');
    }
    setSources(await userLibrary.getSources());
  }

  async function uploadSelectedFile() {
    if (!file) return;
    try {
      await storeSelectedFile(file);
    } catch {
      setMessage('Файл не удалось сохранить в локальную библиотеку.');
      return;
    }
    setMessage('Файл загружен и сохранён в «Мои источники».');
    if (file.name.toLowerCase().endsWith('.pdf')) {
      try {
        const info = await inspectPdf(file);
        setPageCount(info.pageCount);
        setPdfPages(`1-${Math.min(3, info.pageCount)}`);
      } catch {
        setMessage('Файл сохранён, но автоматическое извлечение текста для этого документа не удалось. Попробуйте другую страницу, текстовый PDF или ручную вставку списка.');
      }
      return;
    }
    try {
      const result = await importUserFile(file);
      showPreview(result.items);
      setMessage(`Файл загружен. Извлечено: ${result.items.length}. Проверьте записи.`);
    } catch (error) {
      setMessage(`Файл сохранён, но parser не смог извлечь лексику: ${error instanceof Error ? error.message : 'неизвестная ошибка'}`);
    }
  }

  async function extractPdf() {
    if (!file || !pageCount) return;
    try {
      const pages = locationKind === 'whole' ? Array.from({ length: pageCount }, (_, index) => index + 1) : parsePageRange(pdfPages, pageCount);
      const result = await extractPdfPages(file, pages);
      showPreview(result.items);
      const saved = (await userLibrary.getSources()).find((source) => source.originalFileName === file.name);
      if (saved) await userLibrary.saveSource({ ...saved, processedPages: [...new Set([...saved.processedPages, ...pages])].sort((a, b) => a - b), processedTasks: locationDetails.trim() ? [...new Set([...(saved.processedTasks ?? []), locationDetails.trim()])] : (saved.processedTasks ?? []), locationKind, updatedAt: new Date().toISOString() });
      setSources(await userLibrary.getSources());
      setMessage(
        `Из страниц ${pages.join(', ')} извлечено ${result.items.length} записей.`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Не удалось извлечь страницы.',
      );
    }
  }

  function update(
    id: string,
    field: keyof StructuredLexicalItem,
    value: string,
  ) {
    setPreview((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, [field]: value || null, importStatus: 'parsed' }
          : item,
      ),
    );
  }

  async function save() {
    const selected = preview
      .filter((item) => included.has(item.id))
      .filter((item) => item.german.trim())
      .map((item) => ({
        ...item,
        german: item.german.trim(),
        russian: item.russian?.trim() ?? '',
        importStatus: 'verified' as const,
      }));
    if (!selected.length) {
      setMessage('Выберите хотя бы одну запись с заполненным немецким словом.');
      return;
    }
    try {
      await userLibrary.saveItems(selected);
      const savedIds = new Set((await userLibrary.getItems()).map((item) => item.id));
      if (selected.some((item) => !savedIds.has(item.id))) {
        throw new Error('Контрольная проверка сохранения не пройдена.');
      }
    } catch (error) {
      setMessage(`Не удалось сохранить лексику: ${error instanceof Error ? error.message : 'ошибка локального хранилища'}`);
      return;
    }
    if (file) {
      const now = new Date().toISOString();
      const pages = pageCount
        ? locationKind === 'whole'
          ? Array.from({ length: pageCount }, (_, index) => index + 1)
          : parsePageRange(pdfPages, pageCount)
        : [];
      const sourceId = `source-${file.name.toLocaleLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-')}`;
      const existing = (await userLibrary.getSources()).find(
        (source) => source.id === sourceId,
      );
      const source: UserLexiconSource = {
        id: sourceId,
        name: existing?.name ?? file.name,
        originalFileName: file.name,
        sourceLabel: 'Пользовательский документ',
        grade: null,
        processedPages: [
          ...new Set([...(existing?.processedPages ?? []), ...pages]),
        ].sort((a, b) => a - b),
        extractedItemIds: [
          ...new Set([
            ...(existing?.extractedItemIds ?? []),
            ...selected.map((item) => item.id),
          ]),
        ],
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        fileBlob: file,
        mimeType: file.type,
        format: file.name.split('.').pop()?.toUpperCase() ?? '',
        teachingMaterial: null,
        processedTasks: locationDetails.trim() ? [locationDetails.trim()] : [],
        locationKind,
      };
      await userLibrary.saveSource(source);
    }
    setSources(await userLibrary.getSources());
    onSaved(
      selected,
      selected.length === 1
        ? 'Сохранено: 1 лексическая единица'
        : `Сохранено: ${selected.length} лексических единиц`,
    );
  }

  async function deleteSource(id: string) {
    if (!window.confirm('Удалить сохранённый источник? Это действие нельзя отменить.')) return;
    await userLibrary.deleteSource(id);
    setSources(await userLibrary.getSources());
    setMessage('Файл удалён.');
  }
  function downloadSource(source: UserLexiconSource) {
    if (!source.fileBlob) {
      setMessage('Локальная копия файла недоступна для скачивания.');
      return;
    }
    const url = URL.createObjectURL(source.fileBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = source.originalFileName;
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Файл скачан.');
  }
  async function reopenSource(source: UserLexiconSource) {
    if (!source.fileBlob) {
      setMode('upload');
      setMessage(
        'Локальная копия файла недоступна: выберите исходный документ повторно.',
      );
      return;
    }
    const restored = new File(
      [source.fileBlob],
      source.originalFileName,
      source.mimeType ? { type: source.mimeType } : undefined,
    );
    setFile(restored);
    setMode('upload');
    if (restored.name.toLowerCase().endsWith('.pdf')) {
      try {
        const info = await inspectPdf(restored);
        setPageCount(info.pageCount);
        setPdfPages('');
        setMessage('Файл открыт. Укажите страницы: повторная загрузка PDF не требуется.');
      } catch {
        setMessage('Файл открыт из «Моих источников», но parser не может извлечь текст. Файл сохранён и доступен для скачивания.');
      }
    }
  }
  async function renameSource(source: UserLexiconSource) {
    const name = window.prompt('Новое название источника', source.name)?.trim();
    if (!name) return;
    await userLibrary.saveSource({
      ...source,
      name,
      updatedAt: new Date().toISOString(),
    });
    setSources(await userLibrary.getSources());
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="lexicon-modal wide-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-lexicon-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="panel-title">
          <h2 id="user-lexicon-title">
            {mode === 'sources' ? 'Мои источники' : 'Добавить свою лексику'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Закрыть">
            ×
          </button>
        </div>
        <div className="modal-tabs">
          <button type="button" onClick={() => setMode('paste')}>
            Вставить список
          </button>
          <button type="button" onClick={() => setMode('upload')}>
            Загрузить документ
          </button>
          <button type="button" onClick={() => setMode('sources')}>
            Мои источники
          </button>
        </div>
        {mode === 'paste' && !preview.length && (
          <>
            <div className="modal-tabs" aria-label="Способ ручного добавления">
              <button type="button" className={entryKind === 'single' ? 'selected' : ''} onClick={() => setEntryKind('single')}>Отдельное слово</button>
              <button type="button" className={entryKind === 'list' ? 'selected' : ''} onClick={() => setEntryKind('list')}>Список слов</button>
            </div>
            <label className="field">
              <span>{entryKind === 'single' ? 'Введите одно слово или выражение' : 'Введите каждую лексическую единицу с новой строки'}</span>
            <textarea
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                if (/\r?\n/.test(event.target.value)) setEntryKind('list');
              }}
              rows={entryKind === 'single' ? 3 : 9}
              placeholder={
                entryKind === 'single' ? 'der Apfel — яблоко' : 'der Apfel — яблоко\ndie Birne — груша\nessen — есть'
              }
            />
            </label>
            <button type="button" disabled={!input.trim()} onClick={parseText}>
              {entryKind === 'single' ? 'Проверить слово' : 'Разобрать список и показать preview'}
            </button>
          </>
        )}
        {mode === 'upload' && !preview.length && (
          <section className="upload-panel">
            <label className="file-button">
              Выбрать файл
              <input
                type="file"
                onChange={(event) =>
                  void chooseFile(event.target.files?.[0] ?? null)
                }
              />
            </label>
            <p className="supported-formats">Сохранить можно файл любого формата. Автоматическое извлечение: TXT, CSV, TSV, XLS, XLSX, JSON и PDF с текстовым слоем.</p>
            {file && <><strong>{file.name}</strong><div className="modal-actions"><button className="primary-action" type="button" onClick={() => void uploadSelectedFile()}>Загрузить</button><button type="button" onClick={() => void storeSelectedFile(file).then(() => setMessage('Файл сохранён в «Мои источники».')).catch(() => setMessage('Файл не удалось сохранить в локальную библиотеку.'))}>Сохранить файл</button></div></>}
            {pageCount && (
              <>
                <p>Страниц в PDF: {pageCount}</p>
                <label className="field"><span>Где находится нужная лексика?</span><select value={locationKind} onChange={(event) => setLocationKind(event.target.value as NonNullable<UserLexiconSource['locationKind']>)}><option value="whole">Весь документ</option><option value="pages">Страница / страницы</option><option value="exercise">Номер задания</option><option value="table">Таблица</option><option value="wortschatz">Словарный список / Wortschatz</option><option value="figure">Рисунок с подписями</option><option value="selection">Выделенный фрагмент</option><option value="other">Другое</option></select></label>
                <label className="field page-number-field">
                  <span>{locationKind === 'whole' ? 'Будут обработаны все страницы' : 'Номер страницы или диапазон'}</span>
                  <input
                    value={pdfPages}
                    onChange={(event) => setPdfPages(event.target.value)}
                    placeholder="12, 15, 18-20"
                    disabled={locationKind === 'whole'}
                  />
                  {locationKind !== 'whole' && <small>Например: 8 или 8–12. Будут показаны слова только с указанных страниц.</small>}
                </label>
                {!['whole','pages'].includes(locationKind ?? '') && <label className="field"><span>{locationKind === 'exercise' ? 'Номер задания' : locationKind === 'table' ? 'Номер / описание таблицы' : locationKind === 'figure' ? 'Описание рисунка' : 'Описание фрагмента'}</span><input value={locationDetails} onChange={(event) => setLocationDetails(event.target.value)} placeholder={locationKind === 'exercise' ? 'например, 6b' : ''} /></label>}
                <button type="button" onClick={() => void extractPdf()}>
                  Извлечь лексику с выбранных страниц
                </button>
              </>
            )}
          </section>
        )}
        {message && (
          <p role="status" className="import-status">
            {message}
          </p>
        )}
        {!!preview.length && (
          <>
            <div className="table-scroll import-preview">
              <table>
                <thead>
                  <tr>
                    <th>✓</th>
                    <th>Немецкий</th>
                    <th>Артикль</th>
                    <th>Перевод</th>
                    <th>Часть речи</th>
                    <th>Тема</th>
                    <th>Подтема</th>
                    <th>Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={included.has(item.id)}
                          onChange={() =>
                            setIncluded((old) => {
                              const next = new Set(old);
                              if (next.has(item.id)) next.delete(item.id);
                              else next.add(item.id);
                              return next;
                            })
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={item.german}
                          onChange={(event) =>
                            update(item.id, 'german', event.target.value)
                          }
                        />
                      </td>
                      <td>
                        <select
                          value={item.article ?? ''}
                          onChange={(event) =>
                            update(item.id, 'article', event.target.value)
                          }
                        >
                          <option value="">—</option>
                          <option>der</option>
                          <option>die</option>
                          <option>das</option>
                        </select>
                      </td>
                      <td>
                        <input
                          value={item.russian ?? ''}
                          onChange={(event) =>
                            update(item.id, 'russian', event.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={item.partOfSpeech ?? ''}
                          onChange={(event) =>
                            update(item.id, 'partOfSpeech', event.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={item.theme ?? ''}
                          onChange={(event) =>
                            update(item.id, 'theme', event.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={item.subtheme ?? ''}
                          onChange={(event) =>
                            update(item.id, 'subtheme', event.target.value)
                          }
                        />
                      </td>
                      <td>{item.importStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                onClick={() => {
                  setPreview([]);
                  setIncluded(new Set());
                }}
              >
                Вернуться
              </button>
              <button
                className="primary-action"
                type="button"
                disabled={!included.size}
                onClick={() => void save()}
              >
                Сохранить в мою лексику
              </button>
            </div>
          </>
        )}
        {mode === 'sources' && (
          <div className="source-list">
            {sources.length ? (
              sources.map((source) => (
                <article key={source.id}>
                  <div>
                    <strong>{source.name}</strong>
                    <span>
                      {source.format ?? source.originalFileName.split('.').pop()?.toUpperCase()} · {new Date(source.createdAt).toLocaleDateString('ru-RU')} · класс: {source.grade ?? 'не указан'} · УМК: {source.teachingMaterial ?? 'не указан'} ·
                      страницы:{' '}
                      {source.processedPages.join(', ') || 'не применимо'} ·
                      единиц: {source.extractedItemIds.length}
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => void reopenSource(source)}
                    >
                      Открыть
                    </button>
                    <button
                      type="button"
                      onClick={() => void reopenSource(source)}
                    >
                      Продолжить работу
                    </button>
                    <button type="button" onClick={() => void reopenSource(source)}>Извлечь новую лексику</button>
                    <button type="button" onClick={() => downloadSource(source)}>Скачать</button>
                    <button
                      type="button"
                      onClick={() => void renameSource(source)}
                    >
                      Переименовать
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteSource(source.id)}
                    >
                      Удалить
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="empty-state">
                <strong>Сохранённых источников пока нет</strong>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

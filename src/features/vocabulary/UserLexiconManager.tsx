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

  useEffect(() => {
    void userLibrary.getSources().then(setSources);
  }, []);

  function showPreview(items: StructuredLexicalItem[]) {
    const normalized = items.map((item) => ({
      ...item,
      importStatus:
        item.importStatus ?? (item.russian ? 'parsed' : 'needsReview'),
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
    setMessage('');
    if (value.name.toLowerCase().endsWith('.pdf')) {
      try {
        const info = await inspectPdf(value);
        setPageCount(info.pageCount);
        setPdfPages(`1-${Math.min(3, info.pageCount)}`);
      } catch {
        setMessage('PDF не удалось открыть. Файл не изменён и не сохранён.');
      }
      return;
    }
    try {
      const result = await importUserFile(value);
      showPreview(result.items);
      setMessage(`Извлечено: ${result.items.length}. Проверьте записи.`);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Файл не удалось обработать.',
      );
    }
  }

  async function extractPdf() {
    if (!file || !pageCount) return;
    try {
      const pages = parsePageRange(pdfPages, pageCount);
      const result = await extractPdfPages(file, pages);
      showPreview(result.items);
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
      .map((item) => ({
        ...item,
        importStatus: item.russian
          ? ('verified' as const)
          : ('needsReview' as const),
      }));
    await userLibrary.saveItems(selected);
    if (file) {
      const now = new Date().toISOString();
      const pages = pageCount ? parsePageRange(pdfPages, pageCount) : [];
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
      };
      await userLibrary.saveSource(source);
    }
    onSaved(selected, `Сохранено в «Моя лексика»: ${selected.length}.`);
  }

  async function deleteSource(id: string) {
    await userLibrary.deleteSource(id);
    setSources(await userLibrary.getSources());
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
      const info = await inspectPdf(restored);
      setPageCount(info.pageCount);
      setPdfPages('');
      setMessage(
        'Укажите другие страницы: повторная загрузка PDF не требуется.',
      );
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
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              rows={9}
              placeholder={
                'der Apfel — яблоко\ndie Birne — груша\nessen — есть'
              }
            />
            <button type="button" disabled={!input.trim()} onClick={parseText}>
              Разобрать и показать preview
            </button>
          </>
        )}
        {mode === 'upload' && !preview.length && (
          <section className="upload-panel">
            <label className="file-button">
              Выбрать документ
              <input
                type="file"
                accept=".txt,.csv,.tsv,.xlsx,.xls,.pdf"
                onChange={(event) =>
                  void chooseFile(event.target.files?.[0] ?? null)
                }
              />
            </label>
            {file && <strong>{file.name}</strong>}
            {pageCount && (
              <>
                <p>Страниц в PDF: {pageCount}</p>
                <label className="field">
                  <span>Какие страницы обработать?</span>
                  <input
                    value={pdfPages}
                    onChange={(event) => setPdfPages(event.target.value)}
                    placeholder="12, 15, 18-20"
                  />
                </label>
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
                      {new Date(source.createdAt).toLocaleDateString('ru-RU')} ·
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
                      Извлечь с других страниц
                    </button>
                    <button
                      type="button"
                      onClick={() => void reopenSource(source)}
                    >
                      Продолжить работу
                    </button>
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

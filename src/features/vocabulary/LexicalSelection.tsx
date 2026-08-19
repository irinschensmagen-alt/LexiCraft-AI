import { useEffect, useMemo, useState } from 'react';
import generated from '../../data/generated/lexicon.generated.json';
import horizonteGenerated from '../../data/generated/horizonte.generated.json';
import horizonteReport from '../../data/generated/horizonte-import-report.json';
import wunderkinderGenerated from '../../data/generated/wunderkinder.generated.json';
import wunderkinderReport from '../../data/generated/wunderkinder-import-report.json';
import {
  LEXICRAFT_BASE,
  LEXICRAFT_TOPICS,
} from '../../data/lexicon/lexicraft-base';
import type { GermanProgramTrack } from '../../domain/shared/catalog.types';
import type { VocabularyItem } from '../../domain/vocabulary/vocabulary.types';
import type { StructuredLexicalItem } from '../../services/lexicon-import/types';
import { hasTranscription, isPdfGarbage } from '../../services/lexicon-audit/lexicon-audit';
import { userLibrary } from '../../services/storage/user-library';
import { applyLexicalCorrection } from '../../services/lexical-corrections';
import { LexicalEditor } from './LexicalEditor';
import { UserLexiconManager } from './UserLexiconManager';
import { DUDEN_STYLE_REFERENCE } from '../../data/knowledge/duden-reference';
type SourceMode = 'base' | 'mine' | 'upload' | 'paste';
type BaseCollection =
  | 'lexicraft'
  | 'goethe-a1'
  | 'goethe-a2'
  | 'goethe-b1'
  | 'horizonte'
  | 'wunderkinder'
  | 'duden';
interface HorizonteRecord {
  id: string;
  german: string;
  translation: string | null;
  article: 'der' | 'die' | 'das' | null;
  partOfSpeech: VocabularyItem['partOfSpeech'];
  lexicalUnitType: VocabularyItem['lexicalUnitType'];
  grade: number;
  topicId: string;
  topic: string;
  subtopicIds: string[];
  canonicalAnswer: string;
  acceptedAnswers: string[];
  sourceRef: string;
  sourceFile: string;
  sourcePage: number;
  sourceRawText?: string;
  needsReview?: boolean;
  extractionMethod: 'text-layer' | 'ocr';
}
const SOURCE_LABELS: Record<SourceMode, string> = {
  base: 'База LexiCraft',
  mine: 'Моя лексика',
  upload: 'Загрузить документ',
  paste: 'Вставить список',
};
const TRACKS: Record<GermanProgramTrack, string> = {
  de_first_foreign: 'Немецкий как первый иностранный язык',
  de_second_foreign: 'Немецкий как второй иностранный язык',
};
const normalizeTopicTitle = (title: string) =>
  title
    .toLocaleLowerCase('de-DE')
    .replace(/[’']/g, '')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export interface LexicalSelectionSnapshot {
  track: GermanProgramTrack;
  grade: number;
  setId: string;
  topicId: string;
  subtopicIds: string[];
  selectedIds: string[];
  selectedItems: VocabularyItem[];
}
function toVocabulary(item: StructuredLexicalItem): VocabularyItem {
  const displayForm = item.article ? `${item.article} ${item.german}` : item.german;
  return {
    id: item.id,
    language: 'de',
    educationContexts: ['school'],
    cefrLevels: item.cefr ? [item.cefr] : [],
    schoolGrades: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    topicId: item.theme ?? item.sourceId,
    ...(item.subtheme ? { subtopic: item.subtheme } : {}),
    lexicalUnitType: item.german.includes(' ') ? 'phrase' : 'word',
    lemma: item.german,
    displayForm,
    partOfSpeech: item.article ? 'noun' : 'other',
    canonicalForm: displayForm,
    acceptedAnswers: [...new Set([displayForm, ...item.acceptedAnswers])],
    translationsRu: item.russian ? [item.russian] : [],
    difficulty: 1,
    lexicalComplexity: 'basic',
    tags: [item.sourceId],
    methodicalTags: ['imported'],
    teachingMaterialSetIds: [],
    sourceType: item.sourceId === 'user' ? 'userMaterial' : 'goetheOfficial',
    sourceId: item.sourceId,
    sourceStatus: 'extractedFromSource',
    sourceRefs: [{ sourceId: item.sourceId }],
    audioRefs: [],
    imageRefs: [],
    licenseInfo: 'Источник указан в записи',
    contentRightsStatus:
      item.sourceId === 'user' ? 'userOwned' : 'officialOpenMaterial',
    active:
      item.importStatus !== 'rejected' && item.importStatus !== 'needsReview',
    importStatus: item.importStatus ?? 'parsed',
    ...(item.sourceRawText ? { sourceRawText: item.sourceRawText } : {}),
    languageData: {
      kind: 'german',
      ...(item.article ? { article: item.article } : {}),
    },
  };
}
const official = (generated.items as StructuredLexicalItem[]).map(toVocabulary);
function reliableHorizonte(item: HorizonteRecord) {
  const german = item.german.normalize('NFC');
  const translation = item.translation?.normalize('NFC') ?? '';
  const balanced =
    (german.match(/\(/g)?.length ?? 0) === (german.match(/\)/g)?.length ?? 0);
  return (
    !item.needsReview &&
    !hasTranscription(german) &&
    !isPdfGarbage({ lemma: german, sourceRawText: item.sourceRawText ?? item.sourceRef }) &&
    balanced &&
    !/�|[‚„“”]|\b(der|die|das)\s+\1\b/i.test(german) &&
    (!translation ||
      (/[А-Яа-яЁё]/.test(translation) &&
        !/[A-Za-z]|\d+\s*[/|]\s*\d+/.test(translation)))
  );
}
function reliableWunderkinder(item: HorizonteRecord) {
  const german = item.german.normalize('NFC');
  return !item.needsReview && !hasTranscription(german) &&
    !isPdfGarbage({ lemma: german, sourceRawText: item.sourceRawText ?? item.sourceRef }) &&
    (!item.translation || reliableHorizonte(item));
}
const horizonteItems = (horizonteGenerated.items as HorizonteRecord[]).map(
  (item): VocabularyItem => {
    const reliable = reliableHorizonte(item);
    return {
      id: item.id,
      language: 'de',
      educationContexts: ['school'],
      languageProgramTrack: 'de_second_foreign',
      cefrLevels: [],
      schoolGrades: [item.grade],
      topicId: item.topicId,
      subtopicIds: item.subtopicIds,
      lexicalUnitType: item.lexicalUnitType,
      lemma: item.german.replace(/^(der|die|das) /, ''),
      displayForm: item.german,
      partOfSpeech: item.partOfSpeech,
      canonicalForm: item.canonicalAnswer,
      acceptedAnswers: item.acceptedAnswers,
      translationsRu: item.translation ? [item.translation] : [],
      difficulty: 2,
      lexicalComplexity: 'intermediate',
      tags: ['horizonte', `grade-${item.grade}`],
      methodicalTags: ['textbook-source'],
      teachingMaterialSetIds: [`horizonte-${item.grade}`],
      sourceType: 'userMaterial',
      sourceId: `horizonte-${item.grade}`,
      sourceStatus: 'extractedFromUserProvidedTeachingMaterial',
      sourceRefs: [
        {
          sourceId: `horizonte-${item.grade}`,
          teachingMaterialSetId: `horizonte-${item.grade}`,
          grade: item.grade,
          topic: item.topic,
          page: String(item.sourcePage),
          originalContext: item.sourceRawText ?? item.sourceRef,
        },
      ],
      audioRefs: [],
      imageRefs: [],
      licenseInfo: 'Материалы предоставлены пользователем',
      contentRightsStatus: 'userOwned',
      active: reliable,
      importStatus: reliable ? 'parsed' : 'needsReview',
      sourceRawText: item.sourceRawText ?? item.sourceRef,
      languageData: {
        kind: 'german',
        ...(item.article ? { article: item.article } : {}),
      },
    };
  },
);
const wunderkinderItems = (wunderkinderGenerated.items as HorizonteRecord[]).map(
  (item): VocabularyItem => ({
    ...horizonteItems[0],
    id: item.id,
    language: 'de',
    educationContexts: ['school'],
    languageProgramTrack: 'de_first_foreign',
    cefrLevels: [],
    schoolGrades: [item.grade],
    topicId: item.topicId,
    subtopicIds: item.subtopicIds,
    lexicalUnitType: item.lexicalUnitType,
    lemma: item.german.replace(/^(der|die|das) /, ''),
    displayForm: item.german,
    partOfSpeech: item.partOfSpeech,
    canonicalForm: item.canonicalAnswer,
    acceptedAnswers: item.acceptedAnswers,
    translationsRu: item.translation ? [item.translation] : [],
    difficulty: 2,
    lexicalComplexity: 'intermediate',
    tags: ['wunderkinder', `grade-${item.grade}`],
    methodicalTags: ['textbook-source'],
    teachingMaterialSetIds: [`wunderkinder-${item.grade}`],
    sourceType: 'userMaterial',
    sourceId: `wunderkinder-${item.grade}`,
    sourceStatus: 'extractedFromUserProvidedTeachingMaterial',
    sourceRefs: [{ sourceId: `wunderkinder-${item.grade}`, grade: item.grade, topic: item.topic, page: String(item.sourcePage), originalContext: item.sourceRawText ?? item.sourceRef }],
    audioRefs: [],
    imageRefs: [],
    licenseInfo: 'Материалы предоставлены пользователем',
    contentRightsStatus: 'userOwned',
    active: reliableWunderkinder(item),
    importStatus: reliableWunderkinder(item) ? 'parsed' : 'needsReview',
    sourceRawText: item.sourceRawText ?? item.sourceRef,
    languageData: { kind: 'german', ...(item.article ? { article: item.article } : {}) },
  }),
);
const horizonteGrades = horizonteReport.grades as Array<{
  grade: number;
  topics: Array<{ title: string; subtopics: string[]; items: number }>;
}>;
const wunderkinderGrades = wunderkinderReport.grades as Array<{
  grade: number;
  topics: Array<{ title: string; subtopics: string[]; items: number }>;
}>;
const firstHorizonteTopicId = (grade: number) => {
  const title = horizonteGrades.find((entry) => entry.grade === grade)?.topics[0]
    ?.title;
  return `horizonte-${grade}-${normalizeTopicTitle(title ?? 'Wörterbuch')}`;
};
const firstWunderkinderTopicId = (grade: number) => {
  const title = wunderkinderGrades.find((entry) => entry.grade === grade)?.topics[0]
    ?.title;
  return `wunderkinder-${grade}-${normalizeTopicTitle(title ?? 'Wörterbuch')}`;
};
export function LexicalSelection({
  onContinue,
}: {
  onContinue: (snapshot: LexicalSelectionSnapshot) => void;
}) {
  const [track, setTrack] = useState<GermanProgramTrack>('de_first_foreign'),
    [grade, setGrade] = useState(2),
    [source, setSource] = useState<SourceMode>('base'),
    [collection, setCollection] = useState<BaseCollection>('wunderkinder'),
    [topic, setTopic] = useState(firstWunderkinderTopicId(2)),
    [subtopicsSelected, setSubtopicsSelected] = useState<Set<string>>(
      new Set(),
    ),
    [query, setQuery] = useState(''),
    [selected, setSelected] = useState<Set<string>>(new Set()),
    [mine, setMine] = useState<VocabularyItem[]>([]),
    [managerMode, setManagerMode] = useState<
      'paste' | 'upload' | 'sources' | null
    >(null),
    [importMessage, setImportMessage] = useState('');
  const [editing, setEditing] = useState<VocabularyItem | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'verified' | 'review' | 'corrected' | 'missingTranslation' | 'missingTopic'>('all');
  const [correctionVersion, setCorrectionVersion] = useState(0);
  useEffect(() => {
    void userLibrary
      .getItems()
      .then((values) => setMine(values.map(toVocabulary)));
  }, []);
  useEffect(() => {
    const update = () => setCorrectionVersion((value) => value + 1);
    addEventListener('lexicraft:lexical-corrections', update);
    return () => removeEventListener('lexicraft:lexical-corrections', update);
  }, []);
  const rawSourceItems =
    source === 'mine'
      ? mine
      : collection === 'horizonte'
        ? horizonteItems.filter((item) => item.schoolGrades?.includes(grade))
        : collection === 'wunderkinder'
          ? wunderkinderItems.filter((item) => item.schoolGrades?.includes(grade))
        : collection === 'lexicraft'
          ? LEXICRAFT_BASE
          : official.filter((item) => item.sourceId === collection);
  const sourceItems = useMemo(
    () => {
      // The version event invalidates localStorage-backed corrections.
      void correctionVersion;
      return rawSourceItems.map(applyLexicalCorrection);
    },
    [rawSourceItems, correctionVersion],
  );
  const availableGrades =
    track === 'de_first_foreign'
      ? [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
      : [5, 6, 7, 8, 9, 10, 11];
  const items = useMemo(
    () =>
      sourceItems.filter(
        (item) =>
          item.active &&
          ((collection !== 'lexicraft' && collection !== 'horizonte' && collection !== 'wunderkinder') ||
            source !== 'base' ||
            item.topicId === topic) &&
          (!subtopicsSelected.size ||
            item.subtopicIds?.some((id) => subtopicsSelected.has(id))) &&
          (!query ||
            [item.displayForm, ...item.translationsRu]
              .join(' ')
              .toLocaleLowerCase('ru')
              .includes(query.toLocaleLowerCase('ru'))),
      ),
    [sourceItems, collection, source, topic, subtopicsSelected, query],
  );
  const activeTopics =
    collection === 'horizonte'
      ? (horizonteGrades.find((entry) => entry.grade === grade)?.topics ?? []).filter((entry) => entry.title !== 'Wörterbuch')
          .map((entry) => ({
            id: `horizonte-${grade}-${normalizeTopicTitle(entry.title)}`,
            title: entry.title,
            subtopics: entry.subtopics,
          }))
      : collection === 'wunderkinder'
        ? (wunderkinderGrades.find((entry) => entry.grade === grade)?.topics ?? []).filter((entry) => entry.title !== 'Wörterbuch').map((entry) => ({
            id: `wunderkinder-${grade}-${normalizeTopicTitle(entry.title)}`,
            title: entry.title,
            subtopics: entry.subtopics,
          }))
        : LEXICRAFT_TOPICS.map((entry) => ({
          id: entry.id,
          title: entry.title,
          subtopics: [...entry.subtopics],
        }));
  const subtopics =
    collection === 'horizonte'
      ? (activeTopics.find((value) => value.id === topic)?.subtopics ?? [])
      : collection === 'wunderkinder'
        ? (activeTopics.find((value) => value.id === topic)?.subtopics ?? [])
      : collection === 'lexicraft'
        ? (LEXICRAFT_TOPICS.find((value) => value.id === topic)?.subtopics ??
          [])
        : [];
  const topicItems = sourceItems.filter(
    (item) =>
      source !== 'base' ||
      !['horizonte', 'wunderkinder', 'lexicraft'].includes(collection) ||
      item.topicId === topic,
  );
  const reviewItems = topicItems.filter((item) => {
    if (reviewFilter === 'verified') return item.importStatus === 'verified';
    if (reviewFilter === 'review') return item.importStatus === 'needsReview';
    if (reviewFilter === 'corrected') return item.importStatus === 'verified';
    if (reviewFilter === 'missingTranslation') return !item.translationsRu.length;
    if (reviewFilter === 'missingTopic') return !item.topicId;
    return true;
  });
  function switchSource(value: SourceMode) {
    if (value === 'upload' || value === 'paste') {
      setManagerMode(value);
      return;
    }
    setSource(value);
    setSelected(new Set());
  }
  function saveImported(structured: StructuredLexicalItem[], message: string) {
    const combined = [
      ...structured.map(toVocabulary),
      ...mine.filter((old) => !structured.some((item) => item.id === old.id)),
    ];
    setMine(combined);
    setSource('mine');
    setImportMessage(message);
    setManagerMode(null);
    setSelected(new Set());
  }
  return (
    <>
      <section className="positioning" aria-label="О LexiCraft AI">
        <div>
          <h1>LexiCraft AI</h1>
          <h2>Конструктор контроля лексических знаний</h2>
          <p className="positioning-meta">
            <strong>2–11 классы</strong>
            <span aria-hidden="true"> | </span>
            <span>от «ИгроМир в сундучке»</span>
          </p>
        </div>
        <p className="positioning-note">
          Выберите готовую тематическую базу, официальный Goethe-список или
          добавьте собственную лексику. Отсутствующие в источнике данные
          система не придумывает.
        </p>
      </section>
      <div className="selection-layout">
        <aside className="selection-filters">
          <div className="step-title">
            <span>1</span>
            <h2>Выбор лексики</h2>
          </div>
          <label className="field">
            <span>Язык</span>
            <select disabled defaultValue="de">
              <option value="de">Немецкий язык</option>
            </select>
          </label>
          <label className="field">
            <span>Траектория</span>
            <select
              value={track}
              onChange={(e) => {
                const value = e.target.value as GermanProgramTrack;
                setTrack(value);
                setSource('base');
                setSelected(new Set());
                setSubtopicsSelected(new Set());
                if (value === 'de_second_foreign') {
                  setGrade(5);
                  setCollection('horizonte');
                  setTopic(firstHorizonteTopicId(5));
                } else {
                  setGrade(2);
                  setCollection('wunderkinder');
                  setTopic(firstWunderkinderTopicId(2));
                }
              }}
            >
              {Object.entries(TRACKS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Класс</span>
            <select
              value={grade}
              onChange={(e) => {
                const value = Number(e.target.value);
                setGrade(value);
                setSelected(new Set());
                setSubtopicsSelected(new Set());
                if (collection === 'horizonte')
                  setTopic(firstHorizonteTopicId(value));
                if (collection === 'wunderkinder')
                  setTopic(firstWunderkinderTopicId(value));
              }}
            >
              {availableGrades.map((value) => (
                <option key={value} value={value}>
                  {value} класс
                </option>
              ))}
            </select>
          </label>
          <fieldset className="source-chooser">
            <legend>Источник лексики</legend>
            {Object.entries(SOURCE_LABELS).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={source === id ? 'selected' : ''}
                onClick={() => switchSource(id as SourceMode)}
              >
                {label}
              </button>
            ))}
          </fieldset>
          {source === 'base' && (
            <label className="field">
              <span>Учебник / коллекция</span>
              <select
                value={collection}
                onChange={(e) => {
                  const value = e.target.value as BaseCollection;
                  setCollection(value);
                  if (value === 'lexicraft') setTopic('familie');
                  if (value === 'wunderkinder')
                    setTopic(firstWunderkinderTopicId(grade));
                  setSelected(new Set());
                }}
              >
                {track === 'de_second_foreign' ? (
                  <option value="horizonte">Горизонты · {grade} класс</option>
                ) : (
                  <>
                    <option value="wunderkinder">Wunderkinder Plus · {grade} класс</option>
                    <option value="lexicraft">Авторская база LexiCraft</option>
                    <option value="goethe-a1">Goethe A1 Wortliste</option>
                    <option value="goethe-a2">Goethe A2 Wortliste</option>
                    <option value="goethe-b1">Goethe B1 Wortliste</option>
                  </>
                )}
                <option value="duden">{DUDEN_STYLE_REFERENCE.title} · справочный источник</option>
              </select>
            </label>
          )}
          {(collection === 'lexicraft' || collection === 'horizonte' || collection === 'wunderkinder') &&
            source === 'base' && (
              <>
                <label className="field">
                  <span>Тематическая область</span>
                  <select
                    value={topic}
                    onChange={(e) => {
                      setTopic(e.target.value);
                      setSubtopicsSelected(new Set());
                      setSelected(new Set());
                    }}
                  >
                    {activeTopics.map((value) => (
                      <option key={value.id} value={value.id}>
                        {value.title}
                      </option>
                    ))}
                  </select>
                </label>
                <fieldset className="multi-filter">
                  <legend>Подтемы</legend>
                  {subtopics.length ? (
                    subtopics.map((value, index) => {
                      const id =
                        collection === 'horizonte' || collection === 'wunderkinder'
                          ? `${topic}-sub-${index + 1}`
                          : value;
                      return (
                        <label key={id}>
                          <input
                            type="checkbox"
                            checked={subtopicsSelected.has(id)}
                            onChange={() =>
                              setSubtopicsSelected((current) => {
                                const next = new Set(current);
                                if (next.has(id)) next.delete(id);
                                else next.add(id);
                                return next;
                              })
                            }
                          />
                          <span>{value}</span>
                        </label>
                      );
                    })
                  ) : (
                    <small>
                      В источнике нет отдельной привязки слов к подтемам.
                    </small>
                  )}
                </fieldset>
              </>
            )}
        </aside>
        <section className="lexical-workspace">
          <div className="source-status">
            <div>
              <strong>
                {source === 'mine'
                  ? 'Моя лексика'
                  : collection === 'duden'
                    ? DUDEN_STYLE_REFERENCE.title
                  : collection === 'lexicraft'
                    ? 'Авторская база LexiCraft по теме'
                    : collection === 'horizonte'
                      ? `УМК «Горизонты» · ${grade} класс`
                      : collection === 'wunderkinder'
                        ? `Wunderkinder Plus · ${grade} класс`
                      : `Официальный источник ${collection.toUpperCase()}`}
              </strong>
              <span>
                {collection === 'duden'
                  ? 'Справочный словарь добавлен в каталог. Используется для проверки значения, сочетаемости и употребления; массовый импорт и автоматический перевод отключены.'
                  : <>Найдено: {topicItems.length}. С подтверждённым переводом:{' '}{topicItems.filter((item) => item.translationsRu.length).length}. Без перевода:{' '}{topicItems.filter((item) => !item.translationsRu.length).length}.</>}
              </span>
            </div>
            <button type="button" onClick={() => setManagerMode('paste')}>
              Добавить свою лексику
            </button>
            <button type="button" onClick={() => setManagerMode('sources')}>
              Мои источники
            </button>
            <button type="button" onClick={() => setReviewOpen(true)}>
              Проверить всю лексику темы
            </button>
          </div>
          {importMessage && (
            <p role="status" className="import-status">
              {importMessage}
            </p>
          )}
          <div className="lexical-toolbar">
            <label className="search">
              <span aria-hidden="true">⌕</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по слову или переводу"
              />
              <span className="sr-only">Поиск</span>
            </label>
            <span>
              Найдено: <strong>{items.length}</strong> · Выбрано:{' '}
              <strong>{selected.size}</strong>
            </span>
          </div>
          <div className="actions">
            <button
              type="button"
              onClick={() =>
                setSelected(
                  new Set(
                    items.filter((item) => item.active).map((item) => item.id),
                  ),
                )
              }
            >
              Выбрать всё
            </button>
            <button type="button" onClick={() => setSelected(new Set())}>
              Снять всё
            </button>
            <button
              type="button"
              onClick={() =>
                setSelected(
                  new Set(
                    [...items.filter((item) => item.active)]
                      .sort(() => Math.random() - 0.5)
                      .slice(0, 10)
                      .map((item) => item.id),
                  ),
                )
              }
            >
              Случайно выбрать 10
            </button>
          </div>
          {items.length ? (
            <ul className="word-list">
              {items.map((item) => (
                <li key={item.id}>
                  <div className="word-card">
                  <label className="word-card-select">
                    <input
                      type="checkbox"
                      disabled={!item.active}
                      checked={selected.has(item.id)}
                      onChange={() =>
                        setSelected((current) => {
                          const next = new Set(current);
                          if (next.has(item.id)) next.delete(item.id);
                          else next.add(item.id);
                          return next;
                        })
                      }
                    />
                    <span className="custom-check" aria-hidden="true">
                      ✓
                    </span>
                    <span className="word-main">
                      <strong>{item.displayForm}</strong>
                      <span>
                        {item.translationsRu.join(', ') ||
                          'Перевод отсутствует в источнике'}
                      </span>
                      <small>
                        {item.sourceId === 'lexicraft-base'
                          ? 'Авторская база LexiCraft по теме'
                          : `Источник: ${item.sourceId}`}
                      </small>
                    </span>
                    <span className="word-meta">
                      <span>{item.cefrLevels.join(', ')}</span>
                      <small>
                        {item.importStatus === 'needsReview'
                          ? 'Требует проверки · в задания не включается'
                          : (item.subtopic ?? '')}
                      </small>
                    </span>
                  </label>
                  <button className="pencil-button" type="button" title="Редактировать лексику" aria-label={`Редактировать лексику: ${item.displayForm}`} onClick={() => setEditing(item)}>✏️</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state">
              <strong>В этой библиотеке пока нет лексики</strong>
              <span>Добавьте слова вручную, списком или из файла.</span>
            </div>
          )}
          <div className="continue-bar">
            <span>
              Выбрано единиц: <strong>{selected.size}</strong>
            </span>
            <button
              type="button"
              disabled={!selected.size}
              onClick={() =>
                onContinue({
                  track,
                  grade,
                  setId: '',
                  topicId: topic,
                  subtopicIds: [...subtopicsSelected],
                  selectedIds: [...selected],
                  selectedItems: sourceItems.filter((item) =>
                    selected.has(item.id),
                  ),
                })
              }
            >
              Перейти к контролю →
            </button>
          </div>
        </section>
      </div>
      {managerMode && (
        <UserLexiconManager
          initialMode={managerMode}
          onClose={() => setManagerMode(null)}
          onSaved={saveImported}
        />
      )}
      {reviewOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setReviewOpen(false)}>
          <section className="lexicon-modal wide-modal" role="dialog" aria-modal="true" aria-labelledby="review-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="panel-title"><h2 id="review-title">Проверить всю лексику темы</h2><button type="button" aria-label="Закрыть" onClick={() => setReviewOpen(false)}>×</button></div>
            <div className="modal-tabs">
              {([['all','Все'],['verified','Проверенные'],['review','Требуют проверки'],['corrected','Исправленные вручную'],['missingTranslation','Без перевода'],['missingTopic','Без темы']] as const).map(([id, label]) => <button type="button" className={reviewFilter === id ? 'selected' : ''} key={id} onClick={() => setReviewFilter(id)}>{label}</button>)}
            </div>
            <div className="table-scroll import-preview"><table><thead><tr><th>Немецкий</th><th>Артикль</th><th>Перевод</th><th>Тема</th><th>Подтема</th><th>Источник</th><th>Статус</th><th>✏️</th></tr></thead><tbody>{reviewItems.map((item) => <tr key={item.id}><td>{item.displayForm}</td><td>{item.languageData.kind === 'german' ? item.languageData.article ?? '—' : '—'}</td><td>{item.translationsRu.join('; ') || '—'}</td><td>{item.topicId || '—'}</td><td>{item.subtopic || '—'}</td><td>{item.sourceId}</td><td>{item.importStatus}</td><td><button type="button" title="Редактировать лексику" aria-label={`Редактировать лексику: ${item.displayForm}`} onClick={() => setEditing(item)}>✏️</button></td></tr>)}</tbody></table></div>
          </section>
        </div>
      )}
      {editing && <LexicalEditor item={editing} onClose={() => setEditing(null)} onSaved={() => setCorrectionVersion((value) => value + 1)} />}
    </>
  );
}

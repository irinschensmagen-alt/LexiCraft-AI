import { useState } from 'react';
import type { VocabularyItem } from '../../domain/vocabulary/vocabulary.types';
import {
  applyLexicalCorrection,
  correctionFromItem,
  saveLexicalCorrection,
} from '../../services/lexical-corrections';

export function LexicalEditor({
  item,
  onClose,
  onSaved,
}: {
  item: VocabularyItem;
  onClose: () => void;
  onSaved: (item: VocabularyItem) => void;
}) {
  const initialArticle =
    item.languageData.kind === 'german'
      ? (item.languageData.article ?? null)
      : null;
  const initialGerman = initialArticle
    ? item.displayForm.replace(new RegExp(`^${initialArticle}\\s+`, 'i'), '')
    : item.displayForm;
  const [german, setGerman] = useState(initialGerman);
  const [article, setArticle] = useState(initialArticle ?? '');
  const [translations, setTranslations] = useState(
    item.translationsRu.join('; '),
  );
  const [partOfSpeech, setPartOfSpeech] = useState(item.partOfSpeech);
  const [topic, setTopic] = useState(item.topicId);
  const [subtopic, setSubtopic] = useState(item.subtopic ?? '');
  const source = item.sourceRefs[0];

  function save(excluded = false) {
    const verified = {
      german: german.normalize('NFC').trim(),
      article: (article || null) as 'der' | 'die' | 'das' | null,
      translationsRu: translations
        .split(';')
        .map((value) => value.trim())
        .filter(Boolean),
      partOfSpeech,
      topicId: topic.trim() || item.topicId,
      subtopic: subtopic.trim() || null,
      excluded,
    };
    saveLexicalCorrection(correctionFromItem(item, verified));
    onSaved(applyLexicalCorrection(item));
    onClose();
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="lexicon-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lexical-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="panel-title">
          <h2 id="lexical-editor-title">Редактировать лексику</h2>
          <button type="button" aria-label="Закрыть" onClick={onClose}>×</button>
        </div>
        <label className="field"><span>Немецкое слово / выражение</span><input value={german} onChange={(event) => setGerman(event.target.value)} /></label>
        <label className="field"><span>Артикль</span><select value={article} onChange={(event) => setArticle(event.target.value)}><option value="">—</option><option value="der">der</option><option value="die">die</option><option value="das">das</option></select></label>
        <label className="field"><span>Перевод; несколько вариантов через ;</span><input value={translations} onChange={(event) => setTranslations(event.target.value)} /></label>
        <label className="field"><span>Часть речи</span><select value={partOfSpeech} onChange={(event) => setPartOfSpeech(event.target.value as VocabularyItem['partOfSpeech'])}><option value="noun">Существительное</option><option value="verb">Глагол</option><option value="adjective">Прилагательное</option><option value="adverb">Наречие</option><option value="pronoun">Местоимение</option><option value="preposition">Предлог</option><option value="other">Другое</option></select></label>
        <label className="field"><span>Тема</span><input value={topic} onChange={(event) => setTopic(event.target.value)} /></label>
        <label className="field"><span>Подтема</span><input value={subtopic} onChange={(event) => setSubtopic(event.target.value)} /></label>
        <details className="source-details"><summary>Источник и исходный текст</summary><p>Источник: {item.sourceId}</p><p>Файл: {source?.teachingMaterialSetId ?? source?.sourceId ?? '—'}</p><p>Страница: {source?.page ?? '—'}</p><pre>{item.sourceRawText ?? source?.originalContext ?? '—'}</pre></details>
        <div className="modal-actions">
          <button type="button" onClick={() => save(true)}>Исключить из набора</button>
          <button type="button" onClick={onClose}>Отмена</button>
          <button className="primary-action" type="button" disabled={!german.trim()} onClick={() => save(false)}>Сохранить исправление</button>
        </div>
      </section>
    </div>
  );
}

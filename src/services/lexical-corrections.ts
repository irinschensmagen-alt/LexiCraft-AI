import type { VocabularyItem } from '../domain/vocabulary/vocabulary.types';

const KEY = 'lexicraft:lexical-corrections:v1';

export interface VerifiedLexicalValue {
  german: string;
  article: 'der' | 'die' | 'das' | null;
  translationsRu: string[];
  partOfSpeech: VocabularyItem['partOfSpeech'];
  topicId: string;
  subtopic: string | null;
  excluded: boolean;
}

export interface LexicalCorrection {
  lexicalItemId: string;
  parsedValue: {
    german: string;
    article: 'der' | 'die' | 'das' | null;
    translationsRu: string[];
  };
  verifiedValue: VerifiedLexicalValue;
  updatedAt: string;
}

function read(): LexicalCorrection[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as LexicalCorrection[];
  } catch {
    return [];
  }
}

export function getLexicalCorrections() {
  return read();
}

export function getLexicalCorrection(id: string) {
  return read().find((entry) => entry.lexicalItemId === id) ?? null;
}

export function saveLexicalCorrection(value: LexicalCorrection) {
  const current = read();
  localStorage.setItem(
    KEY,
    JSON.stringify([
      value,
      ...current.filter((entry) => entry.lexicalItemId !== value.lexicalItemId),
    ]),
  );
  window.dispatchEvent(new Event('lexicraft:lexical-corrections'));
  return value;
}

export function correctionFromItem(
  item: VocabularyItem,
  verifiedValue: VerifiedLexicalValue,
): LexicalCorrection {
  const existing = getLexicalCorrection(item.id);
  return {
    lexicalItemId: item.id,
    parsedValue: existing?.parsedValue ?? {
      german: item.displayForm,
      article:
        item.languageData.kind === 'german'
          ? (item.languageData.article ?? null)
          : null,
      translationsRu: item.translationsRu,
    },
    verifiedValue,
    updatedAt: new Date().toISOString(),
  };
}

export function applyLexicalCorrection(item: VocabularyItem): VocabularyItem {
  const correction = getLexicalCorrection(item.id);
  if (!correction) return item;
  const value = correction.verifiedValue;
  const german = value.german.normalize('NFC').trim();
  const canonical = value.article ? `${value.article} ${german}` : german;
  const { subtopic: previousSubtopic, ...withoutSubtopic } = item;
  void previousSubtopic;
  return {
    ...withoutSubtopic,
    lemma: german,
    displayForm: canonical,
    canonicalForm: canonical,
    acceptedAnswers: [canonical],
    translationsRu: value.translationsRu,
    partOfSpeech: value.partOfSpeech,
    topicId: value.topicId,
    ...(value.subtopic ? { subtopic: value.subtopic } : {}),
    active: !value.excluded,
    importStatus: 'verified',
    languageData: {
      kind: 'german',
      ...(value.article ? { article: value.article } : {}),
    },
  };
}

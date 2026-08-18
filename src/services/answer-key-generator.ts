import type {
  AnswerKey,
  GeneratedTask,
  GeneratedTaskType,
} from '../domain/tasks/answer-key.types';
import type { VocabularyItem } from '../domain/vocabulary/vocabulary.types';

const rules = {
  trim: true,
  unicode: 'NFC' as const,
  collapseWhitespace: true,
  caseSensitive: false,
  punctuationSensitive: false,
  normalizeGermanQuotes: true,
};
const normalized = (value: string) =>
  value.normalize('NFC').trim().replace(/\s+/g, ' ');
export class AnswerKeyGenerator {
  generate(
    item: VocabularyItem,
    type: GeneratedTaskType,
    index = 0,
    pool: VocabularyItem[] = [item],
  ): GeneratedTask {
    const id = `task-${type}-${item.id}-${index}`;
    const german = normalized(item.canonicalForm ?? item.displayForm);
    const russian = normalized(item.translationsRu[0] ?? '');
    const articleRequired = type !== 'de-ru' && /^(der|die|das) /.test(german);
    const expected = type === 'de-ru' ? russian : german;
    const accepted = [
      expected,
      ...(type === 'de-ru'
        ? item.translationsRu.slice(1)
        : (item.acceptedAnswers ?? [])),
    ]
      .map(normalized)
      .filter(Boolean);
    const forms = (item.acceptedForms ?? []).map(normalized);
    const distractors = pool
      .filter((candidate) => candidate.id !== item.id)
      .slice(0, 3);
    const correctOptionId = `option-${item.id}`;
    const key: AnswerKey = {
      taskId: id,
      lexicalItemId: item.id,
      templateId: type,
      prompt: this.prompt(type, item, russian, german),
      expectedAnswer: expected,
      acceptedAnswers: [...new Set(accepted)],
      acceptedForms: [...new Set(forms)],
      correctOptionId:
        type === 'multiple-choice' ||
        type === 'word-in-context' ||
        type === 'true-false'
          ? correctOptionId
          : null,
      pairMap: type === 'find-pair' ? { [german]: russian } : null,
      bingoPromptMap: type === 'digital-bingo' ? { [russian]: german } : null,
      missingPositions:
        type === 'missing-letters' ? this.missingPositions(german) : null,
      normalizationRules: rules,
      scoringRule: {
        kind:
          type === 'find-pair'
            ? 'all-pairs'
            : type === 'missing-letters'
              ? 'all-positions'
              : 'exact',
        maxScore: 1,
        partialCredit: false,
      },
      articleRequired,
      caseSensitive: false,
      punctuationSensitive: false,
    };
    return {
      id,
      type,
      lexicalItemId: item.id,
      prompt: key.prompt,
      optionIds:
        type === 'multiple-choice'
          ? [
              correctOptionId,
              ...distractors.map((candidate) => `option-${candidate.id}`),
            ]
          : [],
      answerKey: key,
    };
  }
  generateSet(items: VocabularyItem[], type: GeneratedTaskType) {
    return items.map((item, index) => this.generate(item, type, index, items));
  }
  private prompt(
    type: GeneratedTaskType,
    item: VocabularyItem,
    russian: string,
    german: string,
  ) {
    switch (type) {
      case 'de-ru':
        return german;
      case 'image-word':
        return item.imageUrl ?? `[Изображение недоступно] ${russian}`;
      case 'audio-word':
        return item.audioUrl ?? `[Аудио недоступно] ${russian}`;
      case 'build-word':
        return russian || german;
      case 'missing-letters':
        return [...german]
          .map((letter, index) =>
            index % 3 === 1 && /[A-Za-zÄÖÜäöüß]/.test(letter) ? '_' : letter,
          )
          .join('');
      case 'word-in-context':
        return item.exampleTarget ?? `_____ — ${russian}`;
      case 'true-false':
        return `${german} — ${russian}`;
      case 'correct-mistake':
        return german.replace(/[aeiouäöü]/i, '_');
      default:
        return russian || german;
    }
  }
  private missingPositions(value: string) {
    return [...value].flatMap((letter, index) =>
      index % 3 === 1 && /[A-Za-zÄÖÜäöüß]/.test(letter) ? [index] : [],
    );
  }
}
export const answerKeyGenerator = new AnswerKeyGenerator();
export function checkWithAnswerKey(rawAnswer: string, key: AnswerKey) {
  const normalize = (value: string) => {
    let result = value.normalize(key.normalizationRules.unicode);
    if (key.normalizationRules.trim) result = result.trim();
    if (key.normalizationRules.collapseWhitespace)
      result = result.replace(/\s+/g, ' ');
    if (!key.caseSensitive) result = result.toLocaleLowerCase('de-DE');
    if (!key.punctuationSensitive) result = result.replace(/[.,!?;:„“"']/g, '');
    return result;
  };
  const candidates = [
    key.expectedAnswer,
    ...key.acceptedAnswers,
    ...key.acceptedForms,
  ];
  return candidates.some(
    (candidate) => normalize(candidate) === normalize(rawAnswer),
  );
}

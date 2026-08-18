import { describe, expect, it } from 'vitest';
import {
  LEXICRAFT_BASE,
  LEXICRAFT_TOPIC_COUNTS,
  LEXICRAFT_TOPICS,
} from '../data/lexicon/lexicraft-base';
import {
  answerKeyGenerator,
  checkWithAnswerKey,
} from '../services/answer-key-generator';
import * as XLSX from 'xlsx';
import {
  parseJson,
  parsePlainList,
  parseWorkbook,
  rowsToLexicon,
} from '../services/lexicon-import/parsers';

describe('V5 lexical sources and keys', () => {
  it('keeps every published topic separate and filled with 30 units', () => {
    expect(LEXICRAFT_TOPICS.map((topic) => topic.title)).toEqual([
      'Familie',
      'Freunde',
      'Schule',
      'Umwelt',
    ]);
    expect(Object.values(LEXICRAFT_TOPIC_COUNTS)).toEqual([30, 30, 30, 30]);
  });
  it('normalizes, deduplicates and creates stable ids without inventing translations', () => {
    const first = parsePlainList(
      'lernen\nlernen\ndie Schule ; школа',
      'user',
      'list.txt',
    );
    const second = parsePlainList('lernen', 'user', 'other.txt');
    expect(first.report.duplicatesRemoved).toBe(1);
    expect(first.items[0]?.russian).toBeNull();
    expect(first.items[0]?.id).toBe(second.items[0]?.id);
  });
  it('maps known columns and rejects rows without a German lexical unit', () => {
    const result = rowsToLexicon(
      [
        { Wort: 'die Familie', Russian: 'семья', CEFR: 'A1' },
        { Russian: 'нет слова' },
      ],
      'user',
      'demo.csv',
    );
    expect(result.items).toHaveLength(1);
    expect(result.report.rejectedRows).toBe(1);
    expect(result.items[0]?.russian).toBe('семья');
  });
  it('imports XLSX and rejects malformed JSON clearly', () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      book,
      XLSX.utils.json_to_sheet([{ Wort: 'lernen', Russian: 'учиться' }]),
      'Lexik',
    );
    const bytes = XLSX.write(book, {
      type: 'array',
      bookType: 'xlsx',
    }) as ArrayBuffer;
    expect(parseWorkbook(bytes, 'user', 'demo.xlsx').items[0]?.german).toBe(
      'lernen',
    );
    expect(() => parseJson('{bad', 'user', 'bad.json')).toThrow();
    expect(() => parseJson('{}', 'user', 'bad.json')).toThrow('массив');
  });
  it('generates complete deterministic answer keys for all V5 task types', () => {
    const item = LEXICRAFT_BASE[0]!;
    const types = [
      'ru-de',
      'de-ru',
      'image-word',
      'audio-word',
      'multiple-choice',
      'find-pair',
      'digital-bingo',
      'build-word',
      'missing-letters',
      'word-in-context',
      'true-false',
      'correct-mistake',
    ] as const;
    for (const type of types) {
      const task = answerKeyGenerator.generate(item, type, 0, LEXICRAFT_BASE);
      expect(task.answerKey.expectedAnswer).toBeTruthy();
      expect(task.answerKey.normalizationRules.unicode).toBe('NFC');
      expect(task.answerKey.scoringRule.maxScore).toBe(1);
    }
    const key = answerKeyGenerator.generate(item, 'ru-de').answerKey;
    expect(key.articleRequired).toBe(true);
    expect(checkWithAnswerKey('  DIE   FAMILIE ', key)).toBe(true);
  });
});

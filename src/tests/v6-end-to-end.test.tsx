import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ClassroomManager } from '../features/classroom/ClassroomManager';
import { parseStudents, getClasses } from '../services/classroom-repository';
import { parsePageRange, rowsFromText, textItemsToLines } from '../services/lexicon-import/pdf-import';
import { parsePlainList } from '../services/lexicon-import/parsers';
import { userLibrary } from '../services/storage/user-library';
import { applyLexicalCorrection, correctionFromItem, saveLexicalCorrection } from '../services/lexical-corrections';
import type { VocabularyItem } from '../domain/vocabulary/vocabulary.types';

describe('V6 end-to-end foundations', () => {
  beforeEach(() => localStorage.clear());

  it('parses single PDF pages, ranges and comma-separated ranges', () => {
    expect(parsePageRange('12', 30)).toEqual([12]);
    expect(parsePageRange('12-15', 30)).toEqual([12, 13, 14, 15]);
    expect(parsePageRange('12, 15, 18-20', 30)).toEqual([12, 15, 18, 19, 20]);
    expect(() => parsePageRange('20-18', 30)).toThrow(/Некорректный диапазон/);
    expect(() => parsePageRange('31', 30)).toThrow(/от 1 до 30/);
  });

  it('reconstructs PDF page lines before extracting lexical rows', () => {
    const text = textItemsToLines([
      { str: 'der Junge', transform: [1, 0, 0, 1, 10, 100] },
      { str: '— мальчик', transform: [1, 0, 0, 1, 90, 100] },
      { str: 'die Schule — школа', transform: [1, 0, 0, 1, 10, 80] },
    ]);
    expect(text).toBe('der Junge — мальчик\ndie Schule — школа');
    expect(rowsFromText(text, 12)).toEqual([
      expect.objectContaining({ german: 'Junge', article: 'der', russian: 'мальчик', sourcePage: 12 }),
      expect.objectContaining({ german: 'Schule', article: 'die', russian: 'школа', sourcePage: 12 }),
    ]);
  });

  it('preserves articles, Umlaut and ß in pasted lexical data', () => {
    const result = parsePlainList(
      'der Apfel — яблоко\ndie Übung — упражнение\ndie Straße — улица',
      'user',
      'teacher.txt',
    );
    expect(result.items.map((item) => item.german)).toEqual([
      'Apfel',
      'Übung',
      'Straße',
    ]);
    expect(result.items.map((item) => item.article)).toEqual(['der', 'die', 'die']);
    expect(result.items.map((item) => item.russian)).toEqual([
      'яблоко',
      'упражнение',
      'улица',
    ]);
  });

  it('persists confirmed teacher vocabulary through the replaceable local adapter', async () => {
    const [item] = parsePlainList(
      'das Mädchen — девочка',
      'user',
      'list.txt',
    ).items;
    await userLibrary.saveItems([{ ...item!, importStatus: 'verified' }]);
    await expect(userLibrary.getItems()).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ german: 'Mädchen', article: 'das' }),
      ]),
    );
  });

  it('creates a real class and three system-coded students through UI', () => {
    render(<ClassroomManager />);
    fireEvent.change(screen.getByPlaceholderText('5А'), {
      target: { value: '5Б' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Добавить класс' }));
    const input = screen
      .getAllByRole('textbox')
      .find((element) => element.tagName === 'TEXTAREA')!;
    fireEvent.change(input, {
      target: { value: 'Иванова;Анна\nСмирнов;Павел\nОрлова;Мария' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Добавить учеников' }));
    expect(getClasses()[0]?.students).toHaveLength(3);
    expect(getClasses()[0]?.students.every((student) => student.code)).toBe(
      true,
    );
  });

  it('parses student imports without requiring email', () => {
    expect(parseStudents('Иванова;Анна\nСмирнов;Павел')).toHaveLength(2);
  });

  it('keeps verified teacher corrections and added translations after reload', () => {
    const item = {
      id: 'teacher-correction-word', language: 'de', educationContexts: ['school'], cefrLevels: [], schoolGrades: [5], topicId: 'topic', lexicalUnitType: 'word', lemma: 'StraBe', displayForm: 'die StraBe', partOfSpeech: 'noun', canonicalForm: 'die StraBe', acceptedAnswers: ['die StraBe'], translationsRu: [], difficulty: 1, lexicalComplexity: 'basic', tags: [], methodicalTags: [], teachingMaterialSetIds: [], sourceType: 'userMaterial', sourceId: 'user', sourceStatus: 'userProvided', sourceRefs: [{ sourceId: 'user' }], audioRefs: [], imageRefs: [], licenseInfo: 'user', contentRightsStatus: 'userOwned', active: true, importStatus: 'parsed', languageData: { kind: 'german', article: 'die' },
    } satisfies VocabularyItem;
    saveLexicalCorrection(correctionFromItem(item, { german: 'Straße', article: 'die', translationsRu: ['улица'], partOfSpeech: 'noun', topicId: 'topic', subtopic: null, excluded: false }));
    expect(applyLexicalCorrection(item)).toMatchObject({ displayForm: 'die Straße', canonicalForm: 'die Straße', translationsRu: ['улица'], importStatus: 'verified' });
    expect(applyLexicalCorrection({ ...item, displayForm: 'import overwrite' })).toMatchObject({ displayForm: 'die Straße', translationsRu: ['улица'] });
  });
});

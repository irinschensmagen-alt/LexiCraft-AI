import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ClassroomManager } from '../features/classroom/ClassroomManager';
import { parseStudents, getClasses } from '../services/classroom-repository';
import { parsePageRange } from '../services/lexicon-import/pdf-import';
import { parsePlainList } from '../services/lexicon-import/parsers';
import { userLibrary } from '../services/storage/user-library';

describe('V6 end-to-end foundations', () => {
  beforeEach(() => localStorage.clear());

  it('parses single PDF pages, ranges and comma-separated ranges', () => {
    expect(parsePageRange('12', 30)).toEqual([12]);
    expect(parsePageRange('12-15', 30)).toEqual([12, 13, 14, 15]);
    expect(parsePageRange('12, 15, 18-20', 30)).toEqual([12, 15, 18, 19, 20]);
    expect(() => parsePageRange('20-18', 30)).toThrow(/Некорректный диапазон/);
    expect(() => parsePageRange('31', 30)).toThrow(/от 1 до 30/);
  });

  it('preserves articles, Umlaut and ß in pasted lexical data', () => {
    const result = parsePlainList(
      'der Apfel — яблоко\ndie Übung — упражнение\ndie Straße — улица',
      'user',
      'teacher.txt',
    );
    expect(result.items.map((item) => item.german)).toEqual([
      'der Apfel',
      'die Übung',
      'die Straße',
    ]);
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
        expect.objectContaining({ german: 'das Mädchen' }),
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
});

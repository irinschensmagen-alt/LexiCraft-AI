import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../app/App';
import { ACTIVE_BRAND } from '../shared/branding/brand-config';
import horizonteReport from '../data/generated/horizonte-import-report.json';
import wunderkinderReport from '../data/generated/wunderkinder-import-report.json';

describe('German school teacher UI', () => {
  it('shows only German school scope and no grammar/RKI choices', () => {
    render(<App />);
    expect(screen.getByLabelText('Язык')).toHaveValue('de');
    expect(screen.queryByText('РКИ')).not.toBeInTheDocument();
    expect(screen.queryByText('Грамматика')).not.toBeInTheDocument();
    expect(screen.queryByText('1 класс')).not.toBeInTheDocument();
    expect(screen.getByText('2 класс')).toBeInTheDocument();
    expect(screen.getByText('9 класс')).toBeInTheDocument();
  });

  it('uses lexical sources instead of a mandatory teaching-material shop flow', () => {
    render(<App />);
    expect(screen.queryByLabelText('УМК')).not.toBeInTheDocument();
    expect(screen.getByText('Источник лексики')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'База LexiCraft' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Моя лексика' }),
    ).toBeInTheDocument();
  });

  it('lists the uploaded Duden dictionary as a reference lexical source', () => {
    render(<App />);
    const collection = screen.getByLabelText('Учебник / коллекция');
    expect(within(collection).getByRole('option', { name: /Duden\. Das Stilwörterbuch/ })).toBeInTheDocument();
    fireEvent.change(collection, { target: { value: 'duden' } });
    expect(screen.getByText(/Справочный словарь добавлен в каталог/)).toBeInTheDocument();
  });

  it('shows grade-specific Horizonte vocabulary on the second-foreign path', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Траектория'), {
      target: { value: 'de_second_foreign' },
    });
    expect(screen.getByLabelText('Учебник / коллекция')).toHaveValue('horizonte');
    expect(screen.getByText('Горизонты · 5 класс')).toBeInTheDocument();
    expect(screen.getByLabelText('Тематическая область')).toHaveValue(
      'horizonte-5-kennenlernen',
    );
  });

  it('shows source-derived Wunderkinder topics for grades 2, 5 and 9', () => {
    render(<App />);
    const grade = screen.getByLabelText('Класс');
    const topic = screen.getByLabelText('Тематическая область');
    expect(within(topic).getByRole('option', { name: 'Das sind wir!' })).toBeInTheDocument();
    fireEvent.change(grade, { target: { value: '5' } });
    expect(within(topic).getByRole('option', { name: 'Stadt – Land – Fluss' })).toBeInTheDocument();
    expect(within(topic).queryByRole('option', { name: 'Das sind wir!' })).not.toBeInTheDocument();
    fireEvent.change(grade, { target: { value: '9' } });
    expect(within(topic).getByRole('option', { name: 'Willkommen in Berlin' })).toBeInTheDocument();
  });

  it('shows grade-specific Horizonte topics for grades 7, 8 and 9', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Траектория'), {
      target: { value: 'de_second_foreign' },
    });
    const grade = screen.getByLabelText('Класс');
    const topic = screen.getByLabelText('Тематическая область');
    fireEvent.change(grade, { target: { value: '7' } });
    expect(within(topic).getByRole('option', { name: "Wie war's in den Ferien?" })).toBeInTheDocument();
    expect(document.querySelectorAll('.word-card input:not(:disabled)').length).toBeGreaterThan(0);
    fireEvent.change(grade, { target: { value: '8' } });
    expect(within(topic).getByRole('option', { name: 'Fitness und Sport' })).toBeInTheDocument();
    expect(document.querySelectorAll('.word-card input:not(:disabled)').length).toBeGreaterThan(0);
    fireEvent.change(grade, { target: { value: '9' } });
    expect(within(topic).getByRole('option', { name: 'Beruf' })).toBeInTheDocument();
    expect(document.querySelectorAll('.word-card input:not(:disabled)').length).toBeGreaterThan(0);
  });

  it('renders source topics and topic-bound vocabulary for every supported class', () => {
    render(<App />);
    const track = screen.getByLabelText('Траектория');
    const grade = screen.getByLabelText('Класс');
    const checkTrack = (trackId: string, report: { grades: Array<{ grade: number; topics: Array<{ title: string }> }> }) => {
      fireEvent.change(track, { target: { value: trackId } });
      for (const gradeReport of report.grades) {
        fireEvent.change(grade, { target: { value: String(gradeReport.grade) } });
        const topic = screen.getByLabelText('Тематическая область') as HTMLSelectElement;
        const options = within(topic).getAllByRole('option') as HTMLOptionElement[];
        expect(options.map((option) => option.textContent)).toEqual(gradeReport.topics.filter((entry) => entry.title !== 'Wörterbuch').map((entry) => entry.title));
        for (const option of [options[0], options.at(-1)]) {
          fireEvent.change(topic, { target: { value: option!.value } });
          expect(document.querySelectorAll('.word-card input:not(:disabled)').length, `${trackId} ${gradeReport.grade}: ${option!.textContent}`).toBeGreaterThan(0);
        }
      }
    };
    checkTrack('de_first_foreign', wunderkinderReport);
    checkTrack('de_second_foreign', horizonteReport);
  }, 20_000);

  it('requires vocabulary and then shows three runnable control formats', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Учебник / коллекция'), {
      target: { value: 'lexicraft' },
    });
    const proceed = screen.getByRole('button', { name: /Перейти к контролю/ });
    expect(proceed).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Выбрать всё' }));
    fireEvent.click(proceed);
    expect(screen.getByText('Реально запускаемые шаблоны')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Игра/ })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Игровое упражнение/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Словарный диктант/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Предпросмотр' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/student\/assignment/)).not.toBeInTheDocument();
  });

  it('uses one clickable logo, zoom with VK link, and auth actions', () => {
    render(<App />);
    expect(screen.getAllByAltText('Логотип ИгроМир в сундучке')).toHaveLength(
      1,
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Увеличить логотип ИгроМир в сундучке',
      }),
    );
    expect(
      within(screen.getByRole('dialog')).getByRole('link', {
        name: /Перейти в ИгроМир/,
      }),
    ).toHaveAttribute('href', ACTIVE_BRAND.brandUrl);
    expect(
      screen.getByRole('button', { name: 'Гостевой вход' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Регистрация' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Вход' })).toBeInTheDocument();
  });

  it('creates a local guest session without email', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Гостевой вход' }));
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Введите имя'), {
      target: { value: 'Анна' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Продолжить' }));
    expect(screen.getByText('Гость: Анна')).toBeInTheDocument();
  });

  it('opens an empty real class table without invented student rows', () => {
    render(<App />);
    fireEvent.click(
      screen.getByRole('button', { name: '3. Результаты и ошибки' }),
    );
    expect(
      screen.getByRole('columnheader', { name: 'Фамилия' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Проблемные слова' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Добавьте класс и учеников/)).toBeInTheDocument();
  });
});

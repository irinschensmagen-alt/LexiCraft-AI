import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../app/App';
import { ACTIVE_BRAND } from '../shared/branding/brand-config';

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

  it('shows grade-specific Horizonte vocabulary on the second-foreign path', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Траектория'), {
      target: { value: 'de_second_foreign' },
    });
    expect(screen.getByLabelText('Коллекция')).toHaveValue('horizonte');
    expect(screen.getByText('Горизонты · 5 класс')).toBeInTheDocument();
    expect(screen.getByLabelText('Тематическая область')).toHaveValue(
      'horizonte-5-kennenlernen',
    );
  });

  it('requires vocabulary and then shows three runnable control formats', () => {
    render(<App />);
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

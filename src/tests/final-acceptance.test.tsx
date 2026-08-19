import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../app/App';
import { getAssignments, getStudentResults } from '../services/runtime-repository';
import { getClasses } from '../services/classroom-repository';

describe('final local click-through acceptance', () => {
  beforeEach(() => {
    localStorage.clear();
    history.replaceState({}, '', '/');
  });

  it('runs teacher correction → preview → student attempt → remediation assignment', async () => {
    const view = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Классы и ученики/ }));
    fireEvent.change(screen.getByPlaceholderText('5А'), { target: { value: '5Г' } });
    fireEvent.click(screen.getByRole('button', { name: 'Добавить класс' }));
    const roster = screen.getAllByRole('textbox').find((element) => element.tagName === 'TEXTAREA')!;
    fireEvent.change(roster, { target: { value: 'Иванова;Анна\nСмирнов;Павел' } });
    fireEvent.click(screen.getByRole('button', { name: 'Добавить учеников' }));

    fireEvent.click(screen.getByRole('button', { name: /1\. Лексика/ }));
    fireEvent.change(screen.getByLabelText('Траектория'), { target: { value: 'de_second_foreign' } });
    const pencil = screen.getAllByTitle('Редактировать лексику')[0]!;
    fireEvent.click(pencil);
    const editor = screen.getByRole('dialog', { name: 'Редактировать лексику' });
    const translation = within(editor).getByLabelText(/Перевод/);
    const savedTranslation = (translation as HTMLInputElement).value || 'перевод учителя';
    fireEvent.change(translation, { target: { value: savedTranslation } });
    fireEvent.click(within(editor).getByRole('button', { name: 'Сохранить исправление' }));

    view.unmount();
    render(<App />);
    fireEvent.change(screen.getByLabelText('Траектория'), { target: { value: 'de_second_foreign' } });
    expect(screen.getAllByTitle('Редактировать лексику').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Выбрать всё' }));
    fireEvent.click(screen.getByRole('button', { name: /Перейти к контролю/ }));
    fireEvent.click(screen.getByRole('button', { name: /Словарный диктант/ }));
    const classSelect = screen.getByLabelText('Назначить классу') as HTMLSelectElement;
    fireEvent.change(classSelect, { target: { value: classSelect.options[1]!.value } });
    fireEvent.click(screen.getByRole('button', { name: 'Предпросмотр' }));
    expect(screen.getByText('Предпросмотр учителя')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Подтвердить и создать ссылку' }));
    const first = getAssignments().find((assignment) => assignment.status === 'published')!;
    expect(first).toBeTruthy();

    history.pushState({}, '', `/student/assignment/${first.id}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
    const firstStudent = getClasses()[0]!.students[0]!;
    fireEvent.change(await screen.findByLabelText('Персональный код ученика'), { target: { value: firstStudent.code } });
    fireEvent.click(screen.getByRole('button', { name: 'Подтвердить код' }));
    fireEvent.click(screen.getByRole('button', { name: 'Начать задание' }));
    fireEvent.click(screen.getByRole('button', { name: 'Завершить и отправить' }));
    expect(getStudentResults()).toHaveLength(1);

    history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await waitFor(() => expect(screen.getByRole('button', { name: /Результаты и ошибки/ })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Результаты и ошибки/ }));
    fireEvent.click(screen.getByText('Иванова'));
    expect(screen.getByText(/Карточка ученика/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Создать работу по ошибкам' }));
    fireEvent.click(screen.getByRole('button', { name: /Игровое упражнение/ }));
    fireEvent.click(screen.getByRole('button', { name: /Собери слово/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Предпросмотр' }));
    fireEvent.click(screen.getByRole('button', { name: 'Подтвердить и создать ссылку' }));
    const published = getAssignments().filter((assignment) => assignment.status === 'published');
    expect(published).toHaveLength(2);
    expect(published[0]!.id).not.toBe(first.id);
    expect(published[0]!.template).toBe('buildWord');
  }, 20_000);
});

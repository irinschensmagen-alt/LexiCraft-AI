import { useEffect, useState } from 'react';
import {
  createGuestSession,
  saveGuestSession,
} from '../../services/lexical-control/guest-session';
import { ACTIVE_BRAND } from './brand-config';

type Modal = 'logo' | 'guest' | 'auth' | 'instructions' | null;
interface BrandHeaderProps {
  instructionOpen?: boolean;
  onInstructionOpen?: () => void;
  onInstructionClose?: () => void;
}

export function BrandHeader({ instructionOpen = false, onInstructionOpen, onInstructionClose }: BrandHeaderProps) {
  const [modal, setModal] = useState<Modal>(null);
  const activeModal: Modal = instructionOpen ? 'instructions' : modal;
  const [name, setName] = useState('');
  const [guestName, setGuestName] = useState('');
  useEffect(() => {
    if (!activeModal) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModal(null);
        onInstructionClose?.();
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [activeModal, onInstructionClose]);
  function closeModal() {
    setModal(null);
    onInstructionClose?.();
  }
  function continueAsGuest() {
    if (!name.trim()) return;
    const session = createGuestSession(name);
    saveGuestSession(session);
    setGuestName(session.guestName);
    setModal(null);
  }
  return (
    <>
      <header className="topbar v4-header">
        <div className="product-lockup">
          <button
            className="logo-button"
            type="button"
            onClick={() => setModal('logo')}
            aria-label="Увеличить логотип ИгроМир в сундучке"
          >
            <img src={ACTIVE_BRAND.logoPath} alt="Логотип ИгроМир в сундучке" />
          </button>
          <span>
            <strong>{ACTIVE_BRAND.productName}</strong>
            <small>{ACTIVE_BRAND.tagline}</small>
          </span>
        </div>
        <nav className="auth-actions" aria-label="Вход в систему">
          {guestName && <span className="guest-name">Гость: {guestName}</span>}
          <button
            type="button"
            className="header-instruction-button"
            onClick={onInstructionOpen}
            aria-label="Инструкция: открыть"
            title="Как работать в LexiCraft AI"
          >
            <span aria-hidden="true">?</span>
            Инструкция
          </button>
          <button type="button" onClick={() => setModal('guest')}>
            Гостевой вход
          </button>
          <button type="button" onClick={() => setModal('auth')}>
            Регистрация
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => setModal('auth')}
          >
            Вход
          </button>
        </nav>
      </header>
      {activeModal && (
        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className={`modal-card ${activeModal === 'logo' ? 'logo-modal' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <button
              className="modal-close"
              type="button"
              onClick={closeModal}
              aria-label="Закрыть"
            >
              ×
            </button>
            {activeModal === 'logo' && (
              <>
                <h2 id="modal-title" className="sr-only">
                  ИгроМир в сундучке
                </h2>
                <img
                  src={ACTIVE_BRAND.logoPath}
                  alt={`Увеличенный логотип ${ACTIVE_BRAND.parentBrandName}`}
                />
                <a
                  className="primary-link"
                  href={ACTIVE_BRAND.brandUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Перейти в ИгроМир в сундучке ↗
                </a>
              </>
            )}
            {activeModal === 'guest' && (
              <>
                <h2 id="modal-title">Гостевой вход</h2>
                <p>Имя и сессия сохраняются только на этом устройстве.</p>
                <label className="field">
                  <span>Введите имя</span>
                  <input
                    autoFocus
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') continueAsGuest();
                    }}
                  />
                </label>
                <button
                  className="primary-action"
                  type="button"
                  disabled={!name.trim()}
                  onClick={continueAsGuest}
                >
                  Продолжить
                </button>
              </>
            )}
            {activeModal === 'auth' && (
              <>
                <h2 id="modal-title">Учительский аккаунт</h2>
                <p>
                  Регистрация и постоянное хранение результатов потребуют
                  backend. В текущем MVP доступен локальный гостевой режим.
                </p>
                <button
                  className="primary-action"
                  type="button"
                  onClick={() => {
                    setModal(null);
                    setTimeout(() => setModal('guest'), 0);
                  }}
                >
                  Продолжить как гость
                </button>
              </>
            )}
            {activeModal === 'instructions' && (
              <>
                <h2 id="modal-title">Как работать в LexiCraft AI</h2>
                <ol className="instruction-list">
                  <li>Войдите в систему.</li>
                  <li>Создайте класс и добавьте учеников.</li>
                  <li>Откройте «Лексика» и выберите: траекторию → класс → источник → тему → подтему.</li>
                  <li>Проверьте лексику.</li>
                  <li>Используйте ✏️ для исправления слова, артикля, перевода, темы или другой текстовой информации.</li>
                  <li>После исправления обязательно нажмите «Сохранить исправление».</li>
                  <li>При необходимости добавьте свою лексику: вставьте список или загрузите документ.</li>
                  <li>Выберите нужные слова.</li>
                  <li>Нажмите «Перейти к контролю».</li>
                  <li>Выберите: Игра / Игровое упражнение / Словарный диктант.</li>
                  <li>Настройте параметры задания.</li>
                  <li>Откройте «Предпросмотр».</li>
                  <li>При обнаружении ошибки снова используйте ✏️ и сохраните исправление.</li>
                  <li>Подтвердите задание.</li>
                  <li>Создайте ученическую ссылку или используйте «Выполнение по очереди».</li>
                  <li>Ученик выполняет работу и нажимает «Завершить и отправить».</li>
                  <li>Учитель открывает «Результаты и ошибки».</li>
                  <li>При необходимости создаёт «Работу над ошибками».</li>
                </ol>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}

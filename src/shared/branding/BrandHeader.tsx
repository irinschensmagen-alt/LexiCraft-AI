import { useEffect, useState } from 'react';
import {
  createGuestSession,
  saveGuestSession,
} from '../../services/lexical-control/guest-session';
import { ACTIVE_BRAND } from './brand-config';

type Modal = 'logo' | 'guest' | 'auth' | null;
export function BrandHeader() {
  const [modal, setModal] = useState<Modal>(null);
  const [name, setName] = useState('');
  const [guestName, setGuestName] = useState('');
  useEffect(() => {
    if (!modal) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModal(null);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [modal]);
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
      {modal && (
        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <section
            className={`modal-card ${modal === 'logo' ? 'logo-modal' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <button
              className="modal-close"
              type="button"
              onClick={() => setModal(null)}
              aria-label="Закрыть"
            >
              ×
            </button>
            {modal === 'logo' && (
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
            {modal === 'guest' && (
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
            {modal === 'auth' && (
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
          </section>
        </div>
      )}
    </>
  );
}

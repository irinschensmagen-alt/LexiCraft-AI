import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './shared/styles/global.css';

const redirectedPath = sessionStorage.getItem('lexicraft:pages-redirect');
if (redirectedPath) {
  sessionStorage.removeItem('lexicraft:pages-redirect');
  history.replaceState({}, '', redirectedPath);
}

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element was not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

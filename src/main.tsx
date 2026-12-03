import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/app/ErrorBoundary.tsx';
import { isMapsBillingOrAuthError } from './utils/tawseela.ts';
import './index.css';

interface MapsWindowState {
  gm_authFailure?: () => void;
  __gmpAuthFailed?: boolean;
}

const mapsWindow = window as unknown as MapsWindowState;

const triggerMapsFallback = (): void => {
  mapsWindow.__gmpAuthFailed = true;
  window.dispatchEvent(new CustomEvent('gmp-auth-failure'));
};

mapsWindow.gm_authFailure = () => {
  triggerMapsFallback();
};

const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  const combined = args
    .map((arg) => (arg instanceof Error ? `${arg.name} ${arg.message}` : String(arg)))
    .join(' ');
  if (isMapsBillingOrAuthError(combined)) {
    triggerMapsFallback();
    if (import.meta.env.DEV) {
      console.warn(
        '[Tawseela Maps] Google Maps API billing/auth unavailable; switched to interactive route map.',
        combined
      );
    }
    return;
  }
  if (import.meta.env.DEV) {
    originalConsoleError(...args);
  }
};

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

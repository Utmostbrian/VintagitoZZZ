import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { captureEntryCampaign } from './lib/analytics';
import { env } from './lib/env';
import './styles/theme.css';

// Tras un deploy, una pestaña abierta pide trozos que ya no existen y la app quedaba en blanco: se recarga una vez
// para traer la versión nueva. La marca en sessionStorage evita un bucle si el trozo sigue sin cargar.
const RELOADED_AFTER_DEPLOY = 'vz-reloaded-after-deploy';
window.addEventListener('vite:preloadError', (event) => {
  try {
    if (sessionStorage.getItem(RELOADED_AFTER_DEPLOY)) return;
    sessionStorage.setItem(RELOADED_AFTER_DEPLOY, '1');
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});
window.addEventListener('load', () => {
  try {
    sessionStorage.removeItem(RELOADED_AFTER_DEPLOY);
  } catch {
    // Sin sessionStorage no hay marca que limpiar.
  }
});

/** Con VITE_API_MOCK=true arranca el mock (MSW) antes de pintar, para que la primera petición ya lo use. */
async function startMockIfEnabled() {
  if (!env.apiMock) return;
  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledRequest: 'bypass' });
}

captureEntryCampaign();

startMockIfEnabled().then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});

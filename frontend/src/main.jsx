import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { captureEntryCampaign } from './lib/analytics';
import { env } from './lib/env';
import './styles/theme.css';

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

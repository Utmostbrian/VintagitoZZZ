import { render } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { ToastProvider } from '@/components/ui/Toast';
import { env } from '@/lib/env';

const ADMIN_EMAIL = 'admin@vintagitozzz.test';
const authRequest = (path, body) =>
  fetch(`${env.apiUrl}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Sesión de administrador en el mock y fecha fija para que los períodos sean deterministas. */
export function withAdminSessionAt(isoDate) {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(isoDate));
    await authRequest('/api/auth/login', { email: ADMIN_EMAIL, password: env.mockAdminPassword });
  });
  afterEach(async () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    await authRequest('/api/auth/logout', {});
  });
}

export const renderWithToast = (ui) => render(<ToastProvider>{ui}</ToastProvider>);

/** Intl separa la moneda con un espacio duro; el DOM normalizado usa espacios simples. */
export const plain = (text) => text.replace(/\s+/g, ' ');

/** Simula la descarga del navegador y devuelve el enlace que se habría pulsado. */
export function captureDownload() {
  const captured = {};
  vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    captured.blob = blob;
    return 'blob:descarga';
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function clickAnchor() {
    captured.filename = this.download;
  });
  return captured;
}

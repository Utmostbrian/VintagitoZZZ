import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { hasAnalyticsConsent, saveAnalyticsConsent } from '@/lib/analytics';
import { CookieNotice } from './CookieNotice';

describe('CookieNotice (RNF-07)', () => {
  it('activa la analítica solo cuando el visitante acepta', async () => {
    const user = userEvent.setup();
    render(<CookieNotice />);
    expect(hasAnalyticsConsent()).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(hasAnalyticsConsent()).toBe(true);
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument();
  });

  it('recuerda el rechazo y no vuelve a preguntar', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<CookieNotice />);
    await user.click(screen.getByRole('button', { name: 'Rechazar' }));
    expect(hasAnalyticsConsent()).toBe(false);
    unmount();
    render(<CookieNotice />);
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument();
  });

  it('no aparece si el visitante ya respondió', () => {
    saveAnalyticsConsent(true);
    render(<CookieNotice />);
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasAnalyticsConsent, saveAnalyticsConsent } from '@/lib/analytics';
import { CookieNotice } from './CookieNotice';

const NOTICE_HEIGHT_PX = 176;
const NOTICE_BOTTOM_GAP_PX = 16;

const rootSpace = () => document.documentElement.style.getPropertyValue('--cookie-notice-space');

describe('CookieNotice (RNF-07)', () => {
  afterEach(() => vi.restoreAllMocks());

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

  it('reserva al pie de la página el espacio que tapa mientras está visible (WCAG 2.4.11)', async () => {
    const noticeTop = window.innerHeight - NOTICE_HEIGHT_PX - NOTICE_BOTTOM_GAP_PX;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ y: noticeTop, height: NOTICE_HEIGHT_PX }));
    const user = userEvent.setup();
    render(<CookieNotice />);
    expect(rootSpace()).toBe(`${NOTICE_HEIGHT_PX + NOTICE_BOTTOM_GAP_PX}px`);
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(rootSpace()).toBe('');
  });
});

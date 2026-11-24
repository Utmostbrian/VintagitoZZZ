import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasAnsweredCookieNotice, saveCookieDecision } from '@/lib/analytics';
import { env } from '@/lib/env';
import { CookieNotice } from './CookieNotice';

const GA4_TEST_ID = 'G-TEST000000';
const noticeRegion = () => screen.queryByRole('region', { name: 'COOKIES DE NAVEGACIÓN' });
const gtagScripts = () => document.head.querySelectorAll('script[src^="https://www.googletagmanager.com/gtag/js"]');

describe('CookieNotice (wireframe cookies)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    env.ga4MeasurementId = '';
    gtagScripts().forEach((script) => script.remove());
    delete window.gtag;
    delete window.dataLayer;
  });

  it('muestra el título, los dos párrafos del wireframe y el gato asomándose mientras no hay decisión', () => {
    render(<CookieNotice />);
    const region = noticeRegion();
    expect(within(region).getByRole('heading', { name: 'COOKIES DE NAVEGACIÓN' })).toBeInTheDocument();
    const [first, second] = region.querySelectorAll('p');
    expect(first.textContent).toBe(
      'Utilizamos cookies  para recordar las preferencias del usuario, mantener su sesión, analizar la navegación dentro del sitio y mejorar la experiencia.',
    );
    expect(second.textContent).toBe(
      'Algunas cookies pueden recopilar información técnica como el navegador, dispositivo, páginas visitadas e interacciones realizadas.',
    );
    expect(region.querySelector('img')).toHaveAttribute('src', '/assets/mascot/gato-asomandose.webp');
    expect(within(region).getAllByRole('button').map((button) => button.textContent)).toEqual(['Aceptar', 'Rechazar']);
  });

  it('solo la tarjeta recibe clics: la franja del gato deja pasar los de la página', () => {
    render(<CookieNotice />);
    const region = noticeRegion();
    expect(region).toHaveClass('pointer-events-none');
    expect(within(region).getByRole('button', { name: 'Aceptar' }).closest('.pointer-events-auto')).not.toBeNull();
  });

  it('Aceptar guarda la decisión y cierra el aviso', async () => {
    render(<CookieNotice />);
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(hasAnsweredCookieNotice()).toBe(true);
    expect(noticeRegion()).toBeNull();
  });

  it('Rechazar guarda la decisión, cierra el aviso y no vuelve a aparecer', async () => {
    const { unmount } = render(<CookieNotice />);
    await userEvent.click(screen.getByRole('button', { name: 'Rechazar' }));
    expect(noticeRegion()).toBeNull();
    unmount();
    render(<CookieNotice />);
    expect(noticeRegion()).toBeNull();
  });

  it('no aparece si la decisión ya estaba guardada', () => {
    saveCookieDecision(false);
    render(<CookieNotice />);
    expect(noticeRegion()).toBeNull();
  });

  it('sin localStorage el aviso igual se cierra al responder', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    render(<CookieNotice />);
    await userEvent.click(screen.getByRole('button', { name: 'Rechazar' }));
    expect(noticeRegion()).toBeNull();
  });

  it('Aceptar carga GA4 con el ID de medición del entorno', async () => {
    env.ga4MeasurementId = GA4_TEST_ID;
    render(<CookieNotice />);
    expect(gtagScripts()).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect([...gtagScripts()].map((script) => script.src)).toEqual([`https://www.googletagmanager.com/gtag/js?id=${GA4_TEST_ID}`]);
  });

  it('Rechazar no carga GA4 aunque haya ID de medición', async () => {
    env.ga4MeasurementId = GA4_TEST_ID;
    render(<CookieNotice />);
    await userEvent.click(screen.getByRole('button', { name: 'Rechazar' }));
    expect(gtagScripts()).toHaveLength(0);
    expect(window.gtag).toBeUndefined();
  });

  it('carga GA4 al volver si la aceptación ya estaba guardada', () => {
    env.ga4MeasurementId = GA4_TEST_ID;
    saveCookieDecision(true);
    gtagScripts().forEach((script) => script.remove());
    delete window.gtag;
    render(<CookieNotice />);
    expect(gtagScripts()).toHaveLength(1);
  });

  it('reserva su alto al pie mientras está abierto para que no tape el foco (WCAG 2.4.11)', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(466);
    render(<CookieNotice />);
    expect(document.documentElement.style.scrollPaddingBottom).toBe('466px');
    expect(document.body.style.paddingBottom).toBe('466px');
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(document.documentElement.style.scrollPaddingBottom).toBe('');
    expect(document.body.style.paddingBottom).toBe('');
  });

  // Orden de capas: página (hasta z-20) < aviso (z-30) < desplegable de Colecciones (z-40) < ficha (Modal, z-50).
  it('queda debajo del desplegable de Colecciones y de la ficha, que el visitante abrió a propósito', () => {
    render(<CookieNotice />);
    expect(noticeRegion()).toHaveClass('z-30');
  });
});

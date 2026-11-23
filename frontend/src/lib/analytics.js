import { env } from './env';
import { trackEvent } from '@/services/siteService';

/** Eventos del PRD («Eventos de seguimiento»), con los nombres recomendados de GA4. */
export const EVENT_NAMES = Object.freeze({
  viewItemList: 'view_item_list',
  selectItem: 'select_item',
  viewItem: 'view_item',
  addToCart: 'add_to_cart',
  beginCheckout: 'begin_checkout',
});

const CONSENT_STORAGE_KEY = 'vtz-cookies-aceptadas';

const readConsent = () => {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const hasAnalyticsConsent = () => readConsent() === 'true';

/** Verdadero si el visitante ya aceptó o rechazó el aviso de cookies (RNF-07). */
export const hasAnsweredAnalyticsConsent = () => readConsent() !== null;

export const saveAnalyticsConsent = (accepted) => {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, String(accepted));
  } catch {
    // Sin almacenamiento (modo privado) la analítica queda apagada, que es el estado seguro.
  }
};

/**
 * Registra un evento en GA4 y en el registro propio (TRD 4.5). Solo corre con el aviso
 * de cookies aceptado (RNF-07) y nunca bloquea la interfaz si el registro falla.
 */
export function track(name, params = {}) {
  if (!hasAnalyticsConsent()) return;
  if (env.ga4MeasurementId && typeof window.gtag === 'function') window.gtag('event', name, params);
  trackEvent({ tipo: name, ...params }).catch(() => {});
}

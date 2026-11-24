import { env } from '@/lib/env';
import { trackEvent } from '@/services/siteService';

/** Eventos del PRD («Eventos de seguimiento»), con los nombres recomendados de GA4. */
export const EVENT_NAMES = Object.freeze({
  viewItemList: 'view_item_list',
  selectItem: 'select_item',
  viewItem: 'view_item',
  addToCart: 'add_to_cart',
  beginCheckout: 'begin_checkout',
});

const COOKIE_DECISION_STORAGE_KEY = 'vtz-cookies-aceptadas';
const GTAG_SCRIPT_URL = 'https://www.googletagmanager.com/gtag/js';

const readCookieDecision = () => {
  try {
    return localStorage.getItem(COOKIE_DECISION_STORAGE_KEY);
  } catch {
    return null;
  }
};

const hasAcceptedCookies = () => readCookieDecision() === 'true';

export const hasAnsweredCookieNotice = () => readCookieDecision() !== null;

function loadGoogleAnalytics() {
  const measurementId = env.ga4MeasurementId;
  if (!measurementId || window.gtag) return;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // gtag.js solo procesa los objetos arguments que deja en dataLayer, no arreglos.
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', measurementId);
  const script = document.createElement('script');
  script.async = true;
  script.src = `${GTAG_SCRIPT_URL}?id=${encodeURIComponent(measurementId)}`;
  document.head.append(script);
}

/** GA4 corre solo con el aviso aceptado (TRD §5, RNF-07) y con un ID de medición configurado. */
export const startAnalyticsIfAccepted = () => {
  if (hasAcceptedCookies()) loadGoogleAnalytics();
};

export function saveCookieDecision(accepted) {
  try {
    localStorage.setItem(COOKIE_DECISION_STORAGE_KEY, String(accepted));
  } catch {
    // Sin almacenamiento (modo privado) GA4 queda apagado, que es el estado seguro.
  }
  startAnalyticsIfAccepted();
}

/**
 * Registra un evento propio (TRD 4.5) sin cookies ni identificadores del visitante, así que no espera
 * al aviso de cookies; a GA4 va solo con el aviso aceptado. Nunca bloquea la interfaz si falla.
 */
export function track(name, params = {}) {
  if (hasAcceptedCookies() && typeof window.gtag === 'function') window.gtag('event', name, params);
  trackEvent({ tipo: name, ...params }).catch(() => {});
}

import { MAX_TRACKING_FIELD_LENGTH } from '@vintagitozzz/database/constants';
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
const GA_CLIENT_ID_STORAGE_KEY = 'vtz-ga-client-id';
const CAMPAIGN_STORAGE_KEY = 'vtz-utm';
const GTAG_SCRIPT_URL = 'https://www.googletagmanager.com/gtag/js';

// Consent Mode v2: todo denegado por defecto; aceptar el aviso concede solo la medición, la tienda no usa publicidad.
const DEFAULT_CONSENT = Object.freeze({
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
});
const ACCEPTED_CONSENT = Object.freeze({ analytics_storage: 'granted' });

// Clave del pedido y del evento propio (utmSchema del Core API) → parámetro de la URL y campo de campaña de GA4.
const CAMPAIGN_FIELDS = Object.freeze([
  { key: 'source', query: 'utm_source', ga4: 'campaign_source' },
  { key: 'medium', query: 'utm_medium', ga4: 'campaign_medium' },
  { key: 'campaign', query: 'utm_campaign', ga4: 'campaign_name' },
]);

// Sin almacenamiento (modo privado o cookies bloqueadas) se lee null y no se guarda nada: GA4 queda apagado, que es el
// estado seguro. El storage se pide por nombre porque con las cookies bloqueadas ya leer window.localStorage lanza.
function readStored(storageName, key) {
  try {
    return window[storageName].getItem(key);
  } catch {
    return null;
  }
}

function store(storageName, key, value) {
  try {
    window[storageName].setItem(key, value);
  } catch {
    // Ver readStored.
  }
}

const hasAcceptedCookies = () => readStored('localStorage', COOKIE_DECISION_STORAGE_KEY) === 'true';

export const hasAnsweredCookieNotice = () => readStored('localStorage', COOKIE_DECISION_STORAGE_KEY) !== null;

const saveGaClientId = (clientId) => {
  if (clientId) store('localStorage', GA_CLIENT_ID_STORAGE_KEY, clientId);
};

function loadGoogleAnalytics() {
  const measurementId = env.ga4MeasurementId;
  if (!measurementId || window.gtag) return;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // gtag.js solo procesa los objetos arguments que deja en dataLayer, no arreglos.
    window.dataLayer.push(arguments);
  };
  window.gtag('consent', 'default', DEFAULT_CONSENT);
  window.gtag('consent', 'update', ACCEPTED_CONSENT);
  window.gtag('js', new Date());
  window.gtag('config', measurementId);
  // El client_id llega cuando gtag.js termina de cargar; se guarda para la compra que el Core API manda a GA4 (TRD §4.5).
  window.gtag('get', measurementId, 'client_id', saveGaClientId);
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
  store('localStorage', COOKIE_DECISION_STORAGE_KEY, String(accepted));
  startAnalyticsIfAccepted();
}

/**
 * Campaña de la visita: las utm_* de la URL actual o, si la SPA ya navegó, las de la entrada guardadas en la sesión.
 * Se recortan al tope del Core API para que una URL larga no haga rechazar el pedido.
 */
function currentCampaign() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = CAMPAIGN_FIELDS.filter(({ query }) => params.get(query)).map(({ key, query }) => [
    key,
    params.get(query).slice(0, MAX_TRACKING_FIELD_LENGTH),
  ]);
  if (fromUrl.length) {
    const campaign = Object.fromEntries(fromUrl);
    store('sessionStorage', CAMPAIGN_STORAGE_KEY, JSON.stringify(campaign));
    return campaign;
  }
  try {
    return JSON.parse(readStored('sessionStorage', CAMPAIGN_STORAGE_KEY)) ?? undefined;
  } catch {
    return undefined;
  }
}

/** La URL de entrada trae las utm_*: main.jsx las guarda al arrancar, antes de que la SPA navegue y las pierda. */
export const captureEntryCampaign = currentCampaign;

/** Lo que viaja con POST /api/pedidos (TRD §3): el client_id de GA4 solo con el aviso aceptado, y la campaña. */
export function orderAttribution() {
  const gaClientId = hasAcceptedCookies() ? readStored('localStorage', GA_CLIENT_ID_STORAGE_KEY) : null;
  const utm = currentCampaign();
  return { ...(gaClientId && { ga_client_id: gaClientId }), ...(utm && { utm }) };
}

// El SKU, no el _id: el purchase que manda el Core API usa el SKU y GA4 une vistas y compras por item_id.
const toGaItem = (product, { listName, position }) => ({
  item_id: product.sku,
  item_name: product.titulo,
  price: product.precio,
  ...(listName && { item_list_name: listName }),
  ...(position !== undefined && { index: position }),
});

/** Parámetros ecommerce recomendados por GA4: currency, value, items y la campaña de la visita. */
function toGaParams({ product, products = [], listName, position }, utm) {
  const items = product ? [product] : products;
  const campaign = CAMPAIGN_FIELDS.filter(({ key }) => utm?.[key]).map(({ key, ga4 }) => [ga4, utm[key]]);
  return {
    currency: env.currencyCode,
    value: items.reduce((sum, item) => sum + item.precio, 0),
    items: items.map((item) => toGaItem(item, { listName, position })),
    ...(listName && { item_list_name: listName }),
    ...Object.fromEntries(campaign),
  };
}

/**
 * Registra un evento del PRD. El propio (TRD 4.5) va sin cookies ni identificadores del visitante y con los campos que
 * guarda el Core API, así que no espera al aviso de cookies; a GA4 va con los parámetros ecommerce, solo con el aviso
 * aceptado. `product` es la prenda del evento; `products`, las de una lista o del carrito. Nunca bloquea la interfaz.
 */
export function track(name, { product, products, listName, position } = {}) {
  const utm = currentCampaign();
  if (hasAcceptedCookies() && typeof window.gtag === 'function') {
    window.gtag('event', name, toGaParams({ product, products, listName, position }, utm));
  }
  trackEvent({ tipo: name, product_id: product?._id, utm }).catch(() => {});
}

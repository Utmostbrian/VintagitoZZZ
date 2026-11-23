import { trackEvent } from '@/services/siteService';

/** Eventos del PRD («Eventos de seguimiento»). */
export const EVENT_NAMES = Object.freeze({
  viewItemList: 'view_item_list',
  selectItem: 'select_item',
  viewItem: 'view_item',
  addToCart: 'add_to_cart',
  beginCheckout: 'begin_checkout',
});

/**
 * Registra un evento propio (TRD 4.5) sin cookies ni identificadores del visitante, por eso no
 * necesita aviso de cookies (docs/CAMBIOS_PRD_TRD.md, cambio 7). Nunca bloquea la interfaz si falla.
 */
export function track(name, params = {}) {
  trackEvent({ tipo: name, ...params }).catch(() => {});
}

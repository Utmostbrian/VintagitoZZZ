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
 * Registra un evento en el registro propio (TRD 4.5). Sin cookies ni identificadores del
 * dispositivo, por eso no necesita aviso (docs/CAMBIOS_PRD_TRD.md, cambio 7); nunca bloquea la interfaz.
 */
export function track(name, params = {}) {
  trackEvent({ tipo: name, ...params }).catch(() => {});
}

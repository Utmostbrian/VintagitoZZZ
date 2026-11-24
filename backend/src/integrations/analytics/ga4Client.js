import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

export class GA4Client {
  /**
   * Envía el evento server-side 'purchase' a GA4 usando Measurement Protocol (TRD 4.5)
   * Se ejecuta únicamente cuando el pedido pasa al estado 'pagado'.
   */
  static async enviarCompra(pedido) {
    if (!env.GA4_MEASUREMENT_ID || !env.GA4_API_SECRET) {
      logger.debug('GA4 Measurement Protocol no configurado; omitiendo evento purchase');
      return;
    }

    if (!pedido.ga_client_id) {
      logger.debug({ codigoOrden: pedido.codigo_orden }, 'Pedido sin ga_client_id; omitiendo GA4');
      return;
    }

    const url = `https://www.google-analytics.com/mp/collect?measurement_id=${env.GA4_MEASUREMENT_ID}&api_secret=${env.GA4_API_SECRET}`;

    const itemsGA = pedido.items.map(item => ({
      item_id: item.sku,
      item_name: item.titulo,
      item_variant: item.talla || '',
      price: item.precio_unitario,
      quantity: 1
    }));

    const payload = {
      client_id: pedido.ga_client_id,
      events: [
        {
          name: 'purchase',
          params: {
            transaction_id: pedido.codigo_orden,
            value: pedido.total,
            currency: 'BOB', // Bolivianos
            items: itemsGA
          }
        }
      ]
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        logger.warn({ status: response.status }, 'Error al enviar evento purchase a GA4 Measurement Protocol');
      } else {
        logger.info({ codigoOrden: pedido.codigo_orden }, '✅ Evento purchase enviado a GA4');
      }
    } catch (error) {
      logger.warn({ error: error.message }, 'Excepción al conectar con GA4 Measurement Protocol');
    }
  }
}

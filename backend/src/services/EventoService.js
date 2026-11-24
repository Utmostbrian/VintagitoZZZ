import { Event } from '../models/index.js';
import config from '../config/env.js';
import logger from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

class EventoService {
  /**
   * Lista estricta de tipos de eventos reconocidos segun el PRD.
   */
  static TIPOS_PERMITIDOS = [
    'view_item_list',
    'select_item',
    'view_item',
    'add_to_cart',
    'remove_from_cart',
    'begin_checkout',
    'purchase',
    'select_style',
    'share',
    'page_view',
  ];

  /**
   * Registra un evento analitico propio en MongoDB Atlas.
   */
  async registrar(datos) {
    if (!EventoService.TIPOS_PERMITIDOS.includes(datos.tipo)) {
      throw AppError.badRequest(`Tipo de evento no permitido: ${datos.tipo}`);
    }

    const nuevoEvento = new Event({
      tipo: datos.tipo,
      product_id: datos.product_id || null,
      sesion: datos.sesion || 'anonima',
      filtros: datos.filtros || {},
      utm: datos.utm || {},
    });

    await nuevoEvento.save();
    return nuevoEvento;
  }

  /**
   * Envia el evento purchase a Google Analytics 4 mediante Measurement Protocol.
   */
  async enviarCompra(pedido) {
    const measurementId = config.GA4_MEASUREMENT_ID;
    const apiSecret = config.GA4_API_SECRET;

    if (!measurementId || !apiSecret) {
      return false;
    }

    const clientId = pedido.ga_client_id || '555.555';

    const itemsGA4 = (pedido.items || []).map((item) => ({
      item_id: item.sku,
      item_name: item.titulo,
      price: item.precio_unitario,
      quantity: 1,
    }));

    const cuerpo = {
      client_id: clientId,
      events: [
        {
          name: 'purchase',
          params: {
            transaction_id: pedido.codigo_orden,
            value: pedido.total,
            currency: 'BOB',
            items: itemsGA4,
          },
        },
      ],
    };

    try {
      const url = `https://www.google-analytics.com/mp/collect?measurement_id=${measurementId}&api_secret=${apiSecret}`;
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
      });
      return true;
    } catch (err) {
      logger.warn({ error: err.message }, 'No se pudo enviar evento purchase a GA4');
      return false;
    }
  }
}

export default new EventoService();

import { Event } from '../models/Event.js';
import { GA4Client } from '../integrations/analytics/ga4Client.js';
import { EVENT_TYPES } from '../constants/index.js';
import { ValidationError } from '../errors/index.js';

export class EventoService {
  /**
   * Registra un evento de navegación en la base de datos propia (RF-25)
   */
  static async registrar(datosEvento) {
    if (!EVENT_TYPES.includes(datosEvento.tipo)) {
      throw new ValidationError(`Tipo de evento "${datosEvento.tipo}" no reconocido`);
    }

    return Event.create({
      tipo: datosEvento.tipo,
      product_id: datosEvento.product_id || null,
      sesion: datosEvento.sesion || null,
      filtros: datosEvento.filtros || null,
      utm: datosEvento.utm || null
    });
  }

  /**
   * Envía el evento server-side 'purchase' a GA4 Measurement Protocol
   */
  static async enviarCompra(pedido) {
    return GA4Client.enviarCompra(pedido);
  }
}

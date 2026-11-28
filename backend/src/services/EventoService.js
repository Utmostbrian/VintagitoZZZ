import mongoose from 'mongoose';
import { Event } from '@vintagitozzz/database';
import config from '../config/env.js';
import logger from '../config/logger.js';

class EventoService {
  async registrar(datos) {
    const productId = mongoose.isValidObjectId(datos.product_id)
      ? new mongoose.Types.ObjectId(datos.product_id)
      : null;

    const filtros = {
      ...(datos.filtros || {}),
      ...(datos.lista && { lista: datos.lista }),
      ...(datos.posicion !== undefined && { posicion: datos.posicion }),
      ...(datos.precio !== undefined && { precio: datos.precio }),
      ...(datos.prendas && { prendas: datos.prendas }),
      ...(datos.total !== undefined && { total: datos.total }),
      ...(datos.product_ids && { product_ids: datos.product_ids }),
    };

    const nuevoEvento = new Event({
      tipo: datos.tipo,
      product_id: productId,
      sesion: datos.sesion || 'anonima',
      filtros: Object.keys(filtros).length > 0 ? filtros : null,
      utm: datos.utm || null,
    });

    await nuevoEvento.save();
    return nuevoEvento;
  }

  async enviarCompra(pedido) {
    const measurementId = config.GA4_MEASUREMENT_ID;
    const apiSecret = config.GA4_API_SECRET;

    // Sin el client_id de la cookie de GA4 la compra no se puede atribuir a una sesión.
    if (!measurementId || !apiSecret || !pedido.ga_client_id) {
      return false;
    }

    const itemsGA4 = (pedido.items || []).map((item) => ({
      item_id: item.sku,
      item_name: item.titulo,
      price: item.precio_unitario,
      quantity: 1,
    }));

    const cuerpo = {
      client_id: pedido.ga_client_id,
      events: [
        {
          name: 'purchase',
          params: {
            transaction_id: pedido.codigo_orden,
            value: pedido.total,
            currency: config.CURRENCY_CODE,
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

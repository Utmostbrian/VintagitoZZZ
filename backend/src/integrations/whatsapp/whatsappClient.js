import { env } from '../../config/env.js';

export class WhatsAppClient {
  /**
   * Construye el enlace de clic para chatear de WhatsApp según TRD 4.3
   * @param {Object} params
   * @param {string} params.codigoOrden - Código del pedido (ej: ORD-2026-881)
   * @param {string} params.nombreCliente - Nombre del comprador
   * @param {Array} params.items - Arreglo de prendas [{ titulo, talla, precio_unitario }]
   * @param {number} params.total - Monto total calculado por el servidor
   */
  static generarEnlacePedido({ codigoOrden, nombreCliente, items, total }) {
    // Normalizar número telefónico: solo dígitos internacionales sin '+', espacios o guiones
    const numeroTienda = env.WHATSAPP_BUSINESS_PHONE.replace(/\D/g, '');

    // Construir lista de prendas: "Chaqueta denim (M), Polera gráfica (L)"
    const prendasTexto = items.map(item => {
      const tallaStr = item.talla ? ` (${item.talla})` : '';
      return `${item.titulo}${tallaStr}`;
    }).join(', ');

    // Texto exacto según TRD 4.3 (sin datos personales sensibles como teléfono o dirección)
    const textoMensaje = `Hola, soy ${nombreCliente}. Pedido ${codigoOrden}: ${prendasTexto}. Total: ${total}.`;

    const textoCodificado = encodeURIComponent(textoMensaje);
    const enlace = `https://wa.me/${numeroTienda}?text=${textoCodificado}`;

    return {
      enlace,
      mensaje: textoMensaje
    };
  }
}

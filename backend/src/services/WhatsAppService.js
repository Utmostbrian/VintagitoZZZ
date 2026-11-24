import config from '../config/env.js';

class WhatsAppService {
  /**
   * Construye el texto exacto del mensaje de pedido.
   * Formato: Hola, soy [nombre]. Pedido [codigo]: [Prenda1] ([talla]), [Prenda2] ([talla]). Total: [total].
   */
  construirTextoMensaje(pedido, nombreCliente = 'Cliente') {
    const prendasTexto = pedido.items
      .map((item) => `${item.titulo} (${item.talla || 'U'})`)
      .join(', ');

    return `Hola, soy ${nombreCliente}. Pedido ${pedido.codigo_orden}: ${prendasTexto}. Total: ${pedido.total}.`;
  }

  /**
   * Construye el enlace https://wa.me/<numero>?text=<mensaje>
   */
  construirEnlace(pedido, nombreCliente = 'Cliente') {
    const numero = config.WHATSAPP_BUSINESS_PHONE.replace(/\D/g, '');
    const mensaje = this.construirTextoMensaje(pedido, nombreCliente);
    return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
  }

  /**
   * Construye el enlace wa.me a partir de un texto previamente generado
   */
  construirEnlaceDesdeTexto(textoMensaje) {
    const numero = config.WHATSAPP_BUSINESS_PHONE.replace(/\D/g, '');
    return `https://wa.me/${numero}?text=${encodeURIComponent(textoMensaje)}`;
  }
}

export default new WhatsAppService();

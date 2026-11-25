import config from '../config/env.js';

class WhatsAppService {
  construirTextoMensaje(pedido, nombreCliente = 'Cliente') {
    const prendasTexto = pedido.items
      .map((item) => `${item.titulo} (${item.talla || 'U'})`)
      .join(', ');

    return `Hola, soy ${nombreCliente}. Pedido ${pedido.codigo_orden}: ${prendasTexto}. Total: ${pedido.total}.`;
  }

  construirEnlace(pedido, nombreCliente = 'Cliente') {
    const numero = config.WHATSAPP_BUSINESS_PHONE.replace(/\D/g, '');
    const mensaje = this.construirTextoMensaje(pedido, nombreCliente);
    return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
  }

  construirEnlaceDesdeTexto(textoMensaje) {
    const numero = config.WHATSAPP_BUSINESS_PHONE.replace(/\D/g, '');
    return `https://wa.me/${numero}?text=${encodeURIComponent(textoMensaje)}`;
  }
}

export default new WhatsAppService();

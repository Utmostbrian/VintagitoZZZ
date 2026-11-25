import config from '../config/env.js';

const WHATSAPP_CHAT_URL = 'https://wa.me';

const describeItem = ({ titulo, talla }) => (talla ? `${titulo} (${talla})` : titulo);

class WhatsAppService {
  construirTextoMensaje(pedido, nombreCliente) {
    const saludo = nombreCliente ? `Hola, soy ${nombreCliente}.` : 'Hola.';
    const prendas = pedido.items.map(describeItem).join(', ');
    return `${saludo} Pedido ${pedido.codigo_orden}: ${prendas}. Total: ${pedido.total}.`;
  }

  construirEnlace(pedido, nombreCliente) {
    return this.construirEnlaceDesdeTexto(this.construirTextoMensaje(pedido, nombreCliente));
  }

  construirEnlaceDesdeTexto(textoMensaje) {
    return `${WHATSAPP_CHAT_URL}/${config.WHATSAPP_BUSINESS_PHONE}?text=${encodeURIComponent(textoMensaje)}`;
  }
}

export default new WhatsAppService();

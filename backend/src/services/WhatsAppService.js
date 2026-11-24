import { WhatsAppClient } from '../integrations/whatsapp/whatsappClient.js';
import { Customer } from '../models/Customer.js';

export class WhatsAppService {
  /**
   * Construye el mensaje y enlace wa.me oficial según el TRD 4.3
   */
  static async construirEnlace(pedido) {
    let nombreCliente = 'Cliente';
    if (pedido.cliente_id) {
      const cliente = await Customer.findById(pedido.cliente_id).select('nombre').lean();
      if (cliente && cliente.nombre) {
        nombreCliente = cliente.nombre;
      }
    }

    return WhatsAppClient.generarEnlacePedido({
      codigoOrden: pedido.codigo_orden,
      nombreCliente,
      items: pedido.items,
      total: pedido.total
    });
  }
}

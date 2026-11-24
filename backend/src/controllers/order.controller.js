import { PedidoService } from '../services/PedidoService.js';
import { ReservaService } from '../services/ReservaService.js';

export class OrderController {
  // --- PÚBLICO ---
  static async crearPedido(req, res, next) {
    try {
      const idempotencyKey = req.headers['idempotency-key'] || null;
      const resultado = await PedidoService.crear(req.body, idempotencyKey);

      // Si la clave ya existía responde 200, si es nuevo responde 201 (CP-05)
      const statusCode = resultado.ya_existia ? 200 : 201;

      res.status(statusCode).json({
        pedido: resultado.pedido,
        whatsapp: resultado.whatsapp
      });
    } catch (error) {
      next(error);
    }
  }

  // --- ADMINISTRATIVO (FINANZAS: ADMIN) ---
  static async listarPedidos(req, res, next) {
    try {
      const resultado = await PedidoService.listar(req.query);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }

  static async obtenerPedido(req, res, next) {
    try {
      const pedido = await PedidoService.obtener(req.params.codigo);
      res.status(200).json(pedido);
    } catch (error) {
      next(error);
    }
  }

  static async actualizarPedido(req, res, next) {
    try {
      const { codigo } = req.params;
      const { estado, minutos_extension } = req.body;
      const actor = req.user ? `${req.user.nombre} (${req.user.rol})` : 'admin';

      let respuesta = {};

      // Extender reserva si se solicita
      if (minutos_extension) {
        respuesta.extension = await ReservaService.extender(codigo, minutos_extension);
      }

      // Cambiar estado si se solicita
      if (estado) {
        respuesta.pedido = await PedidoService.cambiarEstado(codigo, estado, actor);
      }

      res.status(200).json(respuesta);
    } catch (error) {
      next(error);
    }
  }
}

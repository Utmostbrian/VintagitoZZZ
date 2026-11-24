import { PedidoService, ReservaService } from '../services/index.js';

export async function crear(req, res, next) {
  try {
    const idempotencyKey = req.headers['idempotency-key'];
    const resultado = await PedidoService.crear(req.body, idempotencyKey);

    const statusCode = resultado.idempotente ? 200 : 201;
    res.status(statusCode).json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function listar(req, res, next) {
  try {
    const resultado = await PedidoService.listar(req.query);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function cambiarEstado(req, res, next) {
  try {
    const { codigo } = req.params;
    const { estado, minutos_extension } = req.body;

    if (minutos_extension) {
      const orden = await ReservaService.extender(codigo, minutos_extension, req.usuario?.email || 'admin');
      return res.status(200).json(orden);
    }

    const orden = await PedidoService.cambiarEstado(
      codigo,
      estado,
      req.usuario?.email || 'admin'
    );
    res.status(200).json(orden);
  } catch (error) {
    next(error);
  }
}

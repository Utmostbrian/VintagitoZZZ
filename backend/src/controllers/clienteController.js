import { ADMIN_PAGE_SIZE, Customer, Order } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';

export async function listar(req, res, next) {
  try {
    const { segmento, limite = ADMIN_PAGE_SIZE.default, pagina = 1 } = req.query;
    const query = {};
    if (segmento) query.segmento = segmento;

    const skip = (Math.max(parseInt(pagina, 10), 1) - 1) * parseInt(limite, 10);

    const [clientes, total] = await Promise.all([
      Customer.find(query).sort({ updatedAt: -1 }).skip(skip).limit(parseInt(limite, 10)).lean(),
      Customer.countDocuments(query),
    ]);

    res.status(200).json({ clientes, total });
  } catch (error) {
    next(error);
  }
}

export async function obtener(req, res, next) {
  try {
    const cliente = await Customer.findById(req.params.id).lean();
    if (!cliente) throw AppError.notFound('Cliente no encontrado');

    const pedidos = await Order.find({ cliente_id: cliente._id }).sort({ createdAt: -1 }).lean();

    res.status(200).json({
      ...cliente,
      pedidos,
    });
  } catch (error) {
    next(error);
  }
}

import { Product } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import logger from '../config/logger.js';

class PublicacionService {
  async programar(id, fecha) {
    const fechaProgramada = new Date(fecha);
    if (isNaN(fechaProgramada.getTime()) || fechaProgramada <= new Date()) {
      throw AppError.badRequest('La fecha programada debe ser futura y valida');
    }

    const prenda = await Product.findById(id);
    if (!prenda) {
      throw AppError.notFound('Prenda no encontrada');
    }

    prenda.estado_publicacion = 'programada';
    prenda.publicar_en = fechaProgramada;
    await prenda.save();

    return prenda;
  }

  // La llama un job cada minuto.
  async publicarProgramadas() {
    const ahora = new Date();

    const resultado = await Product.updateMany(
      {
        estado_publicacion: 'programada',
        publicar_en: { $lte: ahora },
      },
      {
        $set: {
          estado_publicacion: 'publicada',
          fecha_publicacion: ahora,
          publicar_en: null,
        },
      },
    );

    if (resultado.modifiedCount > 0) {
      logger.info({ modificadas: resultado.modifiedCount }, 'Prendas programadas publicadas automaticamente');
    }

    return resultado.modifiedCount;
  }
}

export default new PublicacionService();

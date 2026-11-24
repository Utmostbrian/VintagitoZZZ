import { Product } from '../models/Product.js';
import { PUB_STATUS } from '../constants/index.js';
import { NotFoundError, ValidationError } from '../errors/index.js';
import { logger } from '../config/logger.js';

export class PublicacionService {
  /**
   * Programa la publicación automática de una prenda para una fecha y hora futura (RF-17)
   */
  static async programar(id, fechaHora) {
    const fecha = new Date(fechaHora);
    if (isNaN(fecha.getTime()) || fecha <= new Date()) {
      throw new ValidationError('La fecha y hora de programación debe ser futura');
    }

    const producto = await Product.findById(id);
    if (!producto) {
      throw new NotFoundError('Prenda no encontrada para programar');
    }

    producto.estado_publicacion = PUB_STATUS.PROGRAMADA;
    producto.publicar_en = fecha;
    await producto.save();

    logger.info({ id: producto._id, sku: producto.sku, publicar_en: fecha }, 'Prenda programada');
    return producto;
  }

  /**
   * Publica prendas programadas cuya fecha_hora ya llegó (TRD 4.2)
   * Ejecutado por el job de cada minuto.
   */
  static async publicarProgramadas() {
    const ahora = new Date();

    const resultado = await Product.updateMany(
      {
        estado_publicacion: PUB_STATUS.PROGRAMADA,
        publicar_en: { $lte: ahora }
      },
      {
        $set: {
          estado_publicacion: PUB_STATUS.PUBLICADA,
          fecha_publicacion: ahora,
          publicar_en: null
        }
      }
    );

    if (resultado.modifiedCount > 0) {
      logger.info({ publicados: resultado.modifiedCount }, '🚀 Prendas programadas publicadas automáticamente');
    }

    return resultado.modifiedCount;
  }
}

import { Customer } from '../models/Customer.js';
import { Order } from '../models/Order.js';
import { AsistenteService } from '../services/AsistenteService.js';
import { PrediccionService } from '../services/PrediccionService.js';
import { PublicacionService } from '../services/PublicacionService.js';
import { NotFoundError } from '../errors/index.js';

export class AdminController {
  // --- CLIENTES (RF-19) ---
  static async listarClientes(req, res, next) {
    try {
      const { segmento, limite = 50, pagina = 1 } = req.query;
      const query = {};
      if (segmento) query.segmento = segmento;

      const page = Math.max(Number(pagina) || 1, 1);
      const limit = Math.min(Number(limite) || 50, 100);
      const skip = (page - 1) * limit;

      const [total, clientes] = await Promise.all([
        Customer.countDocuments(query),
        Customer.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean()
      ]);

      res.status(200).json({
        clientes,
        meta: { total, pagina: page, total_paginas: Math.ceil(total / limit) }
      });
    } catch (error) {
      next(error);
    }
  }

  static async obtenerCliente(req, res, next) {
    try {
      const cliente = await Customer.findById(req.params.id).lean();
      if (!cliente) throw new NotFoundError('Cliente no encontrado');

      // Obtener todos los pedidos asociados al cliente (RF-19)
      const pedidos = await Order.find({ cliente_id: cliente._id }).sort({ createdAt: -1 }).lean();

      res.status(200).json({
        ...cliente,
        pedidos
      });
    } catch (error) {
      next(error);
    }
  }

  // --- PUBLICACIÓN PROGRAMADA (RF-17) ---
  static async programarPrenda(req, res, next) {
    try {
      const { id } = req.params;
      const { fecha_hora } = req.body;
      const producto = await PublicacionService.programar(id, fecha_hora);
      res.status(200).json(producto);
    } catch (error) {
      next(error);
    }
  }

  // --- PREDICCIONES (RF-23) ---
  static async obtenerPredicciones(req, res, next) {
    try {
      const datos = await PrediccionService.consultar();
      res.status(200).json(datos);
    } catch (error) {
      next(error);
    }
  }

  static async entrenarPredicciones(req, res, next) {
    try {
      const resultado = await PrediccionService.entrenar();
      res.status(202).json({
        mensaje: 'Entrenamiento ejecutado con éxito',
        resultado
      });
    } catch (error) {
      next(error);
    }
  }

  // --- ASISTENTE IA (RF-24) ---
  static async consultarAsistente(req, res, next) {
    try {
      const { mensaje } = req.body;
      const respuesta = await AsistenteService.responder(mensaje);
      res.status(200).json(respuesta);
    } catch (error) {
      next(error);
    }
  }
}

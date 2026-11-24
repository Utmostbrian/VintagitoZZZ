import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Collection } from '../models/Collection.js';
import { SocialPost } from '../models/SocialPost.js';
import { Style } from '../models/Style.js';
import { GarmentType } from '../models/GarmentType.js';
import { STOCK_STATUS, PUB_STATUS, ROLES } from '../constants/index.js';
import { NotFoundError, ConflictError } from '../errors/index.js';
import { encodeCursor, decodeCursor } from '../utils/cursor.js';

export class ProductoService {
  /**
   * Catálogo público y listado administrativo con filtros y paginación por cursor
   */
  static async listar(filtros = {}, rol = null) {
    const {
      estilo,
      coleccion,
      tipo,
      talla,
      estado,
      precio_min,
      precio_max,
      q,
      orden = 'recientes',
      cursor,
      limite = 24
    } = filtros;

    const query = {};

    // Control de visibilidad según rol
    if (!rol) {
      // Público: solo prendas publicadas
      query.estado_publicacion = PUB_STATUS.PUBLICADA;
      // Por defecto en catálogo público se muestran disponibles o reservadas, o archivo si se solicita
      if (estado) {
        query.estado_stock = estado;
      } else {
        query.estado_stock = { $in: [STOCK_STATUS.DISPONIBLE, STOCK_STATUS.RESERVADA] };
      }
    } else {
      // Admin / Curador: pueden filtrar por estado_publicacion y estado_stock
      if (filtros.estado_publicacion) {
        query.estado_publicacion = filtros.estado_publicacion;
      }
      if (estado) {
        query.estado_stock = estado;
      }
    }

    // Filtros por taxonomía (admiten slugs separados por coma: ?estilo=streetwear,old-money)
    if (estilo) {
      const slugsEstilos = estilo.split(',').map(s => s.trim().toLowerCase());
      const estilosEncontrados = await Style.find({
        $or: [{ slug: { $in: slugsEstilos } }, { slugs_previos: { $in: slugsEstilos } }]
      }).select('_id');
      query.estilo_id = { $in: estilosEncontrados.map(e => e._id) };
    }

    if (coleccion) {
      const slugsColecciones = coleccion.split(',').map(c => c.trim().toLowerCase());
      const coleccionesEncontradas = await Collection.find({
        $or: [{ slug: { $in: slugsColecciones } }, { slugs_previos: { $in: slugsColecciones } }]
      }).select('_id');
      query.coleccion_id = { $in: coleccionesEncontradas.map(c => c._id) };
    }

    if (tipo) {
      const slugsTipos = tipo.split(',').map(t => t.trim().toLowerCase());
      const tiposEncontrados = await GarmentType.find({ slug: { $in: slugsTipos } }).select('_id');
      query.tipo_id = { $in: tiposEncontrados.map(t => t._id) };
    }

    if (talla) {
      const tallas = talla.split(',').map(t => t.trim().toUpperCase());
      query.talla_etiqueta = { $in: tallas };
    }

    // Rango de precio
    if (precio_min !== undefined || precio_max !== undefined) {
      query.precio = {};
      if (precio_min !== undefined) query.precio.$gte = Number(precio_min);
      if (precio_max !== undefined) query.precio.$lte = Number(precio_max);
    }

    // Búsqueda por texto (RF-03)
    if (q && q.trim()) {
      query.$text = { $search: q.trim() };
    }

    // Ordenamiento
    let sort = {};
    if (orden === 'precio_asc') {
      sort = { precio: 1, _id: 1 };
    } else if (orden === 'precio_desc') {
      sort = { precio: -1, _id: 1 };
    } else if (orden === 'condicion_desc') {
      sort = { condicion: -1, _id: 1 };
    } else {
      // Recientes (por defecto)
      sort = { fecha_publicacion: -1, _id: -1 };
    }

    // Paginación por cursor
    if (cursor) {
      const decoded = decodeCursor(cursor);
      if (decoded && decoded.id) {
        if (sort._id === 1) {
          query._id = { $gt: decoded.id };
        } else {
          query._id = { $lt: decoded.id };
        }
      }
    }

    // Proyección: ocultar 'costo' a usuarios públicos y curadores
    let projection = '';
    if (!rol || rol === ROLES.CURADOR) {
      projection = '-costo';
    }

    const limitNumber = Math.min(Number(limite) || 24, 100);

    const [total, productos] = await Promise.all([
      Product.countDocuments(query),
      Product.find(query, projection)
        .sort(sort)
        .limit(limitNumber + 1)
        .populate('estilo_id', 'nombre slug')
        .populate('coleccion_id', 'nombre slug')
        .populate('tipo_id', 'nombre slug')
        .lean()
    ]);

    const hasNext = productos.length > limitNumber;
    if (hasNext) {
      productos.pop();
    }

    const nextCursor = hasNext && productos.length > 0
      ? encodeCursor(productos[productos.length - 1]._id)
      : null;

    return {
      productos,
      meta: {
        total,
        conteo_pagina: productos.length,
        nextCursor,
        filtros_aplicados: {
          estilo,
          coleccion,
          tipo,
          talla,
          precio_min,
          precio_max,
          q,
          orden
        }
      }
    };
  }

  /**
   * Ficha de una prenda por ID con publicaciones sociales vinculadas (RF-04, RF-14)
   */
  static async obtener(id, rol = null) {
    let projection = '';
    if (!rol || rol === ROLES.CURADOR) {
      projection = '-costo';
    }

    const producto = await Product.findById(id, projection)
      .populate('estilo_id', 'nombre slug')
      .populate('coleccion_id', 'nombre slug')
      .populate('tipo_id', 'nombre slug')
      .lean();

    if (!producto) {
      throw new NotFoundError('Prenda no encontrada');
    }

    if (!rol && producto.estado_publicacion !== PUB_STATUS.PUBLICADA) {
      throw new NotFoundError('Prenda no disponible en el catálogo');
    }

    // Vincular publicaciones de redes asociadas
    const publicaciones = await SocialPost.find({ product_ids: id }).lean();

    return {
      ...producto,
      publicaciones_sociales: publicaciones
    };
  }

  /**
   * Prendas destacadas vigentes en su orden manual (RF-06)
   */
  static async listarDestacados() {
    const ahora = new Date();
    return Product.find({
      estado_publicacion: PUB_STATUS.PUBLICADA,
      'destacado.desde': { $lte: ahora },
      'destacado.hasta': { $gte: ahora }
    }, '-costo')
      .sort({ 'destacado.orden': 1, fecha_publicacion: -1 })
      .populate('estilo_id', 'nombre slug')
      .populate('coleccion_id', 'nombre slug')
      .populate('tipo_id', 'nombre slug')
      .lean();
  }

  /**
   * Verifica la disponibilidad de una lista de IDs para depurar el carrito (RF-08, D-02)
   */
  static async verificarDisponibilidad(ids = []) {
    const ahora = new Date();
    const productos = await Product.find({ _id: { $in: ids } }).select('_id sku titulo estado_stock estado_publicacion reservado_hasta').lean();

    return ids.map(id => {
      const p = productos.find(prod => prod._id.toString() === id.toString());
      if (!p) {
        return { id, disponible: false, motivo: 'NO_EXISTE' };
      }

      const estaPublicada = p.estado_publicacion === PUB_STATUS.PUBLICADA;
      const estaDisponible = p.estado_stock === STOCK_STATUS.DISPONIBLE;
      const reservaExpirada = p.estado_stock === STOCK_STATUS.RESERVADA && p.reservado_hasta && p.reservado_hasta < ahora;

      const disponible = estaPublicada && (estaDisponible || reservaExpirada);

      return {
        id: p._id,
        sku: p.sku,
        titulo: p.titulo,
        estado_stock: p.estado_stock,
        disponible
      };
    });
  }

  /**
   * Crea una prenda y copia estilo_id desde la colección (Decisión D-04)
   */
  static async crear(datos, usuarioRol = null) {
    const coleccion = await Collection.findById(datos.coleccion_id);
    if (!coleccion) {
      throw new NotFoundError('La colección especificada no existe');
    }

    // Copiar el estilo de la colección a la prenda (D-04)
    datos.estilo_id = coleccion.estilo_id;

    // Si el usuario es curador, no puede definir costo
    if (usuarioRol === ROLES.CURADOR) {
      delete datos.costo;
    }

    // Si se publica de inmediato, fijar fecha_publicacion
    if (datos.estado_publicacion === PUB_STATUS.PUBLICADA && !datos.fecha_publicacion) {
      datos.fecha_publicacion = new Date();
    }

    try {
      const nuevoProducto = await Product.create(datos);
      return nuevoProducto;
    } catch (err) {
      if (err.code === 11000) {
        throw new ConflictError(`El SKU "${datos.sku}" ya se encuentra registrado`);
      }
      throw err;
    }
  }

  /**
   * Edita una prenda
   */
  static async editar(id, datos, usuarioRol = null) {
    const producto = await Product.findById(id);
    if (!producto) {
      throw new NotFoundError('Prenda no encontrada para editar');
    }

    if (datos.coleccion_id && datos.coleccion_id.toString() !== producto.coleccion_id.toString()) {
      const coleccion = await Collection.findById(datos.coleccion_id);
      if (!coleccion) {
        throw new NotFoundError('La nueva colección especificada no existe');
      }
      datos.estilo_id = coleccion.estilo_id;
    }

    if (usuarioRol === ROLES.CURADOR) {
      delete datos.costo;
    }

    if (datos.estado_publicacion === PUB_STATUS.PUBLICADA && !producto.fecha_publicacion) {
      datos.fecha_publicacion = new Date();
    }

    Object.assign(producto, datos);
    await producto.save();
    return producto;
  }

  /**
   * Elimina una prenda del inventario (Wireframe: 04 · Inventario _ Eliminar producto)
   */
  static async eliminar(id) {
    const producto = await Product.findById(id);
    if (!producto) {
      throw new NotFoundError('Prenda no encontrada para eliminar');
    }

    if (producto.estado_stock === STOCK_STATUS.RESERVADA) {
      throw new ConflictError('No se puede eliminar una prenda con reserva activa en un pedido en curso');
    }

    // Eliminar fotos asociadas de Cloudinary
    if (producto.imagenes && producto.imagenes.length > 0) {
      const { deleteFromCloudinary } = await import('../utils/cloudinaryHelper.js');
      for (const publicId of producto.imagenes) {
        deleteFromCloudinary(publicId, 'image', 'upload').catch(() => {});
      }
    }

    await Product.findByIdAndDelete(id);
    return { eliminado: true, sku: producto.sku };
  }
}

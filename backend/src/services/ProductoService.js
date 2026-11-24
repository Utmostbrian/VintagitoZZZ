import mongoose from 'mongoose';
import { Product, Collection, SocialPost } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import cloudinary from '../config/cloudinary.js';
import { v4 as uuidv4 } from 'uuid';

class ProductoService {
  /**
   * Listado publico de prendas con paginacion por cursor y filtros combinables.
   * Proyecta unicamente campos publicos (sin costo de adquisicion).
   */
  async listar(filtros = {}) {
    const {
      estilo,
      coleccion,
      tipo,
      talla,
      estado,
      precio_min,
      precio_max,
      q,
      orden = 'novedad',
      limite = 24,
      cursor,
    } = filtros;

    const query = {
      estado_publicacion: 'publicada',
    };

    if (estado) {
      const estados = estado.split(',').map((e) => e.trim());
      query.estado_stock = { $in: estados };
    } else {
      query.estado_stock = 'disponible';
    }

    if (estilo) {
      const estilos = estilo.split(',').map((e) => e.trim());
      const queryEstilos = estilos.map((item) =>
        mongoose.isValidObjectId(item) ? new mongoose.Types.ObjectId(item) : item
      );
      query.estilo_id = { $in: queryEstilos };
    }

    if (coleccion) {
      const colecciones = coleccion.split(',').map((c) => c.trim());
      const queryColecciones = colecciones.map((item) =>
        mongoose.isValidObjectId(item) ? new mongoose.Types.ObjectId(item) : item
      );
      query.coleccion_id = { $in: queryColecciones };
    }

    if (tipo) {
      const tipos = tipo.split(',').map((t) => t.trim());
      const queryTipos = tipos.map((item) =>
        mongoose.isValidObjectId(item) ? new mongoose.Types.ObjectId(item) : item
      );
      query.tipo_id = { $in: queryTipos };
    }

    if (talla) {
      const tallas = talla.split(',').map((t) => t.trim().toUpperCase());
      query.talla_etiqueta = { $in: tallas };
    }

    if (precio_min !== undefined || precio_max !== undefined) {
      query.precio = {};
      if (precio_min !== undefined) query.precio.$gte = Number(precio_min);
      if (precio_max !== undefined) query.precio.$lte = Number(precio_max);
    }

    if (q && q.trim()) {
      query.$text = { $search: q.trim() };
    }

    if (cursor && mongoose.isValidObjectId(cursor)) {
      query._id = { $lt: new mongoose.Types.ObjectId(cursor) };
    }

    const sortOptions = {};
    if (orden === 'precio_asc') {
      sortOptions.precio = 1;
      sortOptions._id = -1;
    } else if (orden === 'precio_desc') {
      sortOptions.precio = -1;
      sortOptions._id = -1;
    } else {
      sortOptions.fecha_publicacion = -1;
      sortOptions._id = -1;
    }

    const tamano = Math.min(Math.max(parseInt(limite, 10) || 24, 1), 100);

    const proyeccion = {
      _id: 1,
      sku: 1,
      titulo: 1,
      descripcion: 1,
      precio: 1,
      talla_etiqueta: 1,
      medidas_cm: 1,
      condicion: 1,
      detalles_uso: 1,
      estado_stock: 1,
      imagenes: 1,
      coleccion_id: 1,
      estilo_id: 1,
      tipo_id: 1,
      fecha_publicacion: 1,
      destacado: 1,
    };

    const [datos, total] = await Promise.all([
      Product.find(query, proyeccion)
        .sort(sortOptions)
        .limit(tamano + 1)
        .populate('estilo_id', 'nombre slug')
        .populate('coleccion_id', 'nombre slug')
        .populate('tipo_id', 'nombre slug')
        .lean(),
      Product.countDocuments(query),
    ]);

    let siguiente_cursor = null;
    if (datos.length > tamano) {
      const siguienteElemento = datos.pop();
      siguiente_cursor = siguienteElemento._id.toString();
    }

    return {
      datos,
      total,
      siguiente_cursor,
      filtros_aplicados: {
        estilo,
        coleccion,
        tipo,
        talla,
        estado,
        precio_min,
        precio_max,
        orden,
      },
    };
  }

  /**
   * Obtiene la ficha completa de una prenda publicada con sus publicaciones sociales vinculadas.
   */
  async obtener(id) {
    if (!mongoose.isValidObjectId(id)) {
      throw AppError.notFound('Prenda no encontrada');
    }

    const prenda = await Product.findOne(
      { _id: id, estado_publicacion: 'publicada' },
      { costo: 0 }
    )
      .populate('estilo_id', 'nombre slug')
      .populate('coleccion_id', 'nombre slug')
      .populate('tipo_id', 'nombre slug')
      .lean();

    if (!prenda) {
      throw AppError.notFound('Prenda no encontrada o no disponible');
    }

    const publicaciones = await SocialPost.find({ product_ids: id }).lean();

    return {
      ...prenda,
      publicaciones_vinculadas: publicaciones,
    };
  }

  /**
   * Obtiene las prendas con destacado vigente, ordenadas por destacado.orden.
   */
  async listarDestacados() {
    const ahora = new Date();
    const prendas = await Product.find(
      {
        estado_publicacion: 'publicada',
        estado_stock: 'disponible',
        'destacado.desde': { $lte: ahora },
        'destacado.hasta': { $gte: ahora },
      },
      { costo: 0 }
    )
      .sort({ 'destacado.orden': 1 })
      .populate('estilo_id', 'nombre slug')
      .populate('coleccion_id', 'nombre slug')
      .populate('tipo_id', 'nombre slug')
      .lean();

    return prendas;
  }

  /**
   * Consulta rapida de disponibilidad para depurar el carrito en localStorage.
   */
  async verificarDisponibilidad(ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return [];
    }

    const objectIds = ids.filter((id) => mongoose.isValidObjectId(id));
    const prendas = await Product.find(
      { _id: { $in: objectIds } },
      { _id: 1, estado_stock: 1, estado_publicacion: 1, reservado_hasta: 1 }
    ).lean();

    const ahora = new Date();

    return prendas.map((p) => {
      let estadoReal = p.estado_stock;
      if (
        p.estado_stock === 'reservada' &&
        p.reservado_hasta &&
        new Date(p.reservado_hasta) < ahora
      ) {
        estadoReal = 'disponible';
      }
      return {
        id: p._id.toString(),
        estado_stock: p.estado_publicacion === 'publicada' ? estadoReal : 'no_disponible',
      };
    });
  }

  /**
   * Alta de una nueva prenda desde el panel de administracion.
   */
  async crear(datos, archivos = []) {
    const coleccion = await Collection.findById(datos.coleccion_id).lean();
    if (!coleccion) {
      throw AppError.badRequest('La coleccion seleccionada no existe');
    }

    const imagenesPublicIds = [];
    for (const archivo of archivos) {
      const publicId = await this._subirFotoCloudinary(archivo);
      imagenesPublicIds.push(publicId);
    }

    if (datos.imagenes && Array.isArray(datos.imagenes)) {
      imagenesPublicIds.push(...datos.imagenes);
    }

    const prenda = new Product({
      ...datos,
      estilo_id: coleccion.estilo_id,
      imagenes: imagenesPublicIds,
      fecha_publicacion:
        datos.estado_publicacion === 'publicada' ? new Date() : null,
    });

    await prenda.save();
    return prenda;
  }

  /**
   * Modificacion de prenda. Actualiza copia de estilo_id si se traslada de coleccion.
   */
  async editar(id, datos, archivos = []) {
    if (!mongoose.isValidObjectId(id)) {
      throw AppError.notFound('Prenda no encontrada');
    }

    const prenda = await Product.findById(id);
    if (!prenda) {
      throw AppError.notFound('Prenda no encontrada');
    }

    if (datos.coleccion_id && datos.coleccion_id.toString() !== prenda.coleccion_id.toString()) {
      const coleccion = await Collection.findById(datos.coleccion_id).lean();
      if (!coleccion) {
        throw AppError.badRequest('La coleccion seleccionada no existe');
      }
      prenda.estilo_id = coleccion.estilo_id;
    }

    if (archivos.length > 0) {
      const nuevasImagenes = [];
      for (const archivo of archivos) {
        const publicId = await this._subirFotoCloudinary(archivo);
        nuevasImagenes.push(publicId);
      }
      prenda.imagenes = [...prenda.imagenes, ...nuevasImagenes];
    }

    if (
      datos.estado_publicacion === 'publicada' &&
      prenda.estado_publicacion !== 'publicada'
    ) {
      prenda.fecha_publicacion = new Date();
    }

    Object.assign(prenda, datos);
    await prenda.save();
    return prenda;
  }

  async _subirFotoCloudinary(archivo) {
    return new Promise((resolve, reject) => {
      const uniqueFilename = `${uuidv4()}`;
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'vintagitozzz/products',
          public_id: uniqueFilename,
          resource_type: 'image',
          type: 'upload',
        },
        (error, result) => {
          if (error) return reject(new AppError(500, 'ERROR_CLOUDINARY', 'Fallo al subir imagen'));
          resolve(result.public_id);
        }
      );
      uploadStream.end(archivo.buffer);
    });
  }
}

export default new ProductoService();

import mongoose from 'mongoose';
import { Product, Coleccion, GarmentType, Style, SocialPost, Order, PRODUCT_PAGE_SIZE, grossProfit } from '@vintagitozzz/database';
import { ACTIVE_COLLECTION, ACTIVE_COLLECTION_POPULATE, ACTIVE_STYLE, ACTIVE_STYLE_POPULATE } from '../utils/activeTaxonomy.js';
import { AppError } from '../utils/AppError.js';
import { slugify } from '../utils/slugify.js';
import { availableStockFilter, effectiveStockState } from '../utils/stockState.js';
import IndexNowService from './IndexNowService.js';
import { MEDIA_FOLDERS, uploadToCloudinary } from './mediaStorage.js';
import { collectionMembersMatch } from './productTaxonomy.js';

const pageSize = (limite) =>
  Math.min(Math.max(parseInt(limite, 10) || PRODUCT_PAGE_SIZE.default, 1), PRODUCT_PAGE_SIZE.max);

const isPublished = (product) => product.estado_publicacion === 'publicada';

// El precio de compra y la ganancia bruta son solo del administrador (TRD §5). La ganancia se deriva al
// responder y no se guarda, para que nunca quede desfasada del precio o del costo.
const costProjection = (rol) => (rol === 'admin' ? '+costo' : '-costo');

function forRole(product, rol) {
  const { costo, ...visible } = product;
  if (rol !== 'admin') return visible;
  return { ...visible, costo: costo ?? null, ganancia_bruta: grossProfit(product.precio, costo) };
}

// Pedido que reserva la prenda, para que el admin lo avance desde Inventario (el PATCH de pedidos es adminOnly).
// Basta el código, el estado y cuántas prendas arrastra la acción; null si la prenda no tiene pedido o ya no existe.
const RESERVATION_ORDER_POPULATE = { path: 'reservado_orden', select: 'codigo_orden estado_flujo items.product_id' };

function withReservationOrder({ reservado_orden: order, ...product }) {
  if (!order) return { ...product, reservado_orden: null, pedido: null };
  const pedido = { codigo_orden: order.codigo_orden, estado_flujo: order.estado_flujo, prendas: order.items.length };
  return { ...product, reservado_orden: order._id, pedido };
}

/** Taxonomía que nombra un filtro del catálogo: IDs o slugs separados por coma, solo entre los `visible`. */
function findTaxonomy(Model, filterValue, visible = {}, fields = '_id') {
  const parts = filterValue.split(',').map((part) => part.trim()).filter(Boolean);
  const ids = parts.filter((part) => mongoose.isValidObjectId(part));
  const slugs = parts.filter((part) => !mongoose.isValidObjectId(part));
  return Model.find({ ...visible, $or: [{ _id: { $in: ids } }, { slug: { $in: slugs } }] }).select(fields).lean();
}

const taxonomyIds = async (Model, filterValue, visible) =>
  (await findTaxonomy(Model, filterValue, visible)).map((item) => item._id);

/**
 * Pide una prenda de más para saber si hay otra página y la descarta. El cursor es la última prenda mostrada: la
 * consulta siguiente arranca estrictamente después de él, así que usar la descartada la saltaría.
 */
function nextPageCursor(datos, tamano) {
  if (datos.length <= tamano) return null;
  datos.pop();
  return datos.at(-1)._id.toString();
}

/** Grupos del listado del panel, en orden: reservas vigentes, disponibles (incluye las vencidas) y agotadas. */
const STOCK_GROUP_FILTERS = [
  (at) => ({ estado_stock: 'reservada', $nor: [availableStockFilter(at)] }),
  availableStockFilter,
  () => ({ estado_stock: 'vendida' }),
];

/**
 * El cursor del panel lleva la hora de la primera página: los grupos se calculan siempre con ella, así una reserva que
 * vence entre páginas sigue en su grupo y no se repite entre las disponibles. Un cursor inválido vuelve al principio.
 */
const toAdminCursor = (startedAt, group, id) => `${startedAt.getTime()}_${group}_${id}`;

function parseAdminCursor(cursor = '') {
  const [, time, group, lastId] = /^(\d{1,15})_([0-2])_([0-9a-f]{24})$/i.exec(cursor) ?? [];
  if (!lastId) return { startedAt: new Date(), group: 0, lastId: null };
  return { startedAt: new Date(Number(time)), group: Number(group), lastId };
}

/** Prendas de una página recorriendo los grupos desde el cursor, con `_id` descendente dentro de cada uno. */
async function findAdminPage(query, { cursor, tamano, rol }) {
  const { startedAt, group: firstGroup, lastId } = parseAdminCursor(cursor);
  const found = [];
  for (let group = firstGroup; group < STOCK_GROUP_FILTERS.length && found.length <= tamano; group += 1) {
    const afterCursor = group === firstGroup && lastId ? { _id: { $lt: lastId } } : {};
    const products = await Product.find({ $and: [query, STOCK_GROUP_FILTERS[group](startedAt), afterCursor] })
      .select(costProjection(rol))
      .sort({ _id: -1 })
      .limit(tamano + 1 - found.length)
      .populate('estilo_id', 'nombre slug')
      .populate('coleccion_id', 'nombre slug')
      .populate('tipo_id', 'nombre slug')
      .populate(rol === 'admin' ? RESERVATION_ORDER_POPULATE : [])
      .lean();
    found.push(...products.map((product) => ({ product, group })));
  }
  const page = found.slice(0, tamano);
  const last = page.at(-1);
  return {
    datos: page.map(({ product }) => product),
    siguiente_cursor: found.length > tamano ? toAdminCursor(startedAt, last.group, last.product._id) : null,
  };
}

class ProductoService {
  /**
   * Catálogo público con proyección limpia, filtros por ID o slug y facetas de talla.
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
      limite,
      cursor,
    } = filtros;

    const query = {
      estado_publicacion: 'publicada',
    };

    if (estado) {
      const estados = estado.split(',').map((e) => e.trim()).filter(Boolean);
      query.estado_stock = { $in: estados };
    } else {
      query.estado_stock = { $ne: 'vendida' };
    }

    if (estilo) query.estilo_id = { $in: await taxonomyIds(Style, estilo, ACTIVE_STYLE) };
    if (coleccion) Object.assign(query, collectionMembersMatch(await findTaxonomy(Coleccion, coleccion, ACTIVE_COLLECTION, '_id prendas')));
    if (tipo) query.tipo_id = { $in: await taxonomyIds(GarmentType, tipo) };

    if (talla) {
      const tallas = talla.split(',').map((t) => t.trim().toUpperCase()).filter(Boolean);
      query.talla_etiqueta = { $in: tallas };
    }

    if (precio_min !== undefined || precio_max !== undefined) {
      query.precio = {};
      if (precio_min !== undefined && precio_min !== '') query.precio.$gte = Number(precio_min);
      if (precio_max !== undefined && precio_max !== '') query.precio.$lte = Number(precio_max);
      if (Object.keys(query.precio).length === 0) delete query.precio;
    }

    if (q && q.trim()) {
      query.$text = { $search: q.trim() };
    }

    const sortOptions = {};
    if (orden === 'precio_asc') {
      sortOptions.precio = 1;
      sortOptions._id = 1;
    } else if (orden === 'precio_desc') {
      sortOptions.precio = -1;
      sortOptions._id = -1;
    } else {
      sortOptions.fecha_publicacion = -1;
      sortOptions._id = -1;
    }

    if (cursor && mongoose.isValidObjectId(cursor)) {
      const cursorDoc = await Product.findById(cursor).select('precio fecha_publicacion _id').lean();
      if (cursorDoc) {
        if (orden === 'precio_asc') {
          query.$or = [
            { precio: { $gt: cursorDoc.precio } },
            { precio: cursorDoc.precio, _id: { $gt: cursorDoc._id } },
          ];
        } else if (orden === 'precio_desc') {
          query.$or = [
            { precio: { $lt: cursorDoc.precio } },
            { precio: cursorDoc.precio, _id: { $lt: cursorDoc._id } },
          ];
        } else {
          const cursorDate = cursorDoc.fecha_publicacion ?? new Date(0);
          query.$or = [
            { fecha_publicacion: { $lt: cursorDate } },
            { fecha_publicacion: cursorDate, _id: { $lt: cursorDoc._id } },
          ];
        }
      }
    }

    const tamano = pageSize(limite);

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
      reservado_hasta: 1,
      imagenes: 1,
      coleccion_id: 1,
      estilo_id: 1,
      tipo_id: 1,
      fecha_publicacion: 1,
      destacado: 1,
    };

    const [datos, total, facetasTallaAgg] = await Promise.all([
      Product.find(query, proyeccion)
        .sort(sortOptions)
        .limit(tamano + 1)
        .populate('estilo_id', 'nombre slug')
        .populate('coleccion_id', 'nombre slug')
        .populate('tipo_id', 'nombre slug')
        .lean(),
      Product.countDocuments(query),
      Product.aggregate([
        { $match: { estado_publicacion: 'publicada', estado_stock: { $ne: 'vendida' }, talla_etiqueta: { $nin: [null, ''] } } },
        { $group: { _id: '$talla_etiqueta', total: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const siguiente_cursor = nextPageCursor(datos, tamano);

    const ahora = new Date();
    const items = datos.map((p) => ({ ...p, estado_stock: effectiveStockState(p, ahora) }));

    const facetas_talla = facetasTallaAgg.map((f) => ({ talla: f._id, cantidad: f.total }));

    return {
      items,
      total,
      siguiente_cursor,
      filtros: {
        estilo: estilo ? estilo.split(',').map((e) => e.trim()).filter(Boolean) : [],
        coleccion: coleccion ? coleccion.split(',').map((c) => c.trim()).filter(Boolean) : [],
        tipo: tipo ? tipo.split(',').map((t) => t.trim()).filter(Boolean) : [],
        talla: talla ? talla.split(',').map((t) => t.trim().toUpperCase()).filter(Boolean) : [],
        estado: estado ? estado.split(',').map((e) => e.trim()).filter(Boolean) : [],
        precio_min: precio_min !== undefined && precio_min !== '' ? Number(precio_min) : null,
        precio_max: precio_max !== undefined && precio_max !== '' ? Number(precio_max) : null,
        q: q?.trim() ?? '',
        orden,
        facetas_talla,
      },
      facetas_talla,
    };
  }

  async obtener(id) {
    if (!mongoose.isValidObjectId(id)) {
      throw AppError.notFound('Prenda no encontrada');
    }

    const prenda = await Product.findOne(
      { _id: id, estado_publicacion: 'publicada' },
      { costo: 0 },
    )
      .populate(ACTIVE_STYLE_POPULATE)
      .populate(ACTIVE_COLLECTION_POPULATE)
      .populate('tipo_id', 'nombre slug')
      .lean();

    if (!prenda) {
      throw AppError.notFound('Prenda no encontrada o no disponible');
    }

    const publicaciones = await SocialPost.find({ product_ids: id }).lean();

    return {
      ...prenda,
      estado_stock: effectiveStockState(prenda),
      publicaciones,
    };
  }

  async listarDestacados() {
    const ahora = new Date();
    const prendas = await Product.find(
      {
        'estado_publicacion': 'publicada',
        'estado_stock': 'disponible',
        // Sin fecha de inicio o de fin (como las del seed), la prenda queda destacada sin límite por ese lado.
        'destacado.orden': { $ne: null },
        '$and': [
          { $or: [{ 'destacado.desde': null }, { 'destacado.desde': { $lte: ahora } }] },
          { $or: [{ 'destacado.hasta': null }, { 'destacado.hasta': { $gte: ahora } }] },
        ],
      },
      { costo: 0 },
    )
      .sort({ 'destacado.orden': 1 })
      .populate('estilo_id', 'nombre slug')
      .populate('coleccion_id', 'nombre slug')
      .populate('tipo_id', 'nombre slug')
      .lean();

    return prendas.map((p) => ({
      _id: p._id,
      sku: p.sku,
      titulo: p.titulo,
      precio: p.precio,
      talla_etiqueta: p.talla_etiqueta,
      estado_stock: p.estado_stock,
      estilo_id: p.estilo_id,
      coleccion_id: p.coleccion_id,
      tipo_id: p.tipo_id,
      imagenes: (p.imagenes || []).slice(0, 1),
    }));
  }

  /**
   * Verifica stock para el carrito de compras. Nunca omite IDs inexistentes.
   */
  async verificarDisponibilidad(ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return [];
    }

    const validObjectIds = ids.filter((id) => mongoose.isValidObjectId(id));
    const prendas = await Product.find(
      { _id: { $in: validObjectIds } },
      { _id: 1, estado_stock: 1, estado_publicacion: 1, reservado_hasta: 1 },
    ).lean();

    const byId = new Map(prendas.map((p) => [p._id.toString(), p]));
    const ahora = new Date();

    return ids.map((id) => {
      const product = byId.get(String(id));
      if (!product || product.estado_publicacion !== 'publicada') {
        return { id, estado_stock: 'vendida' };
      }
      return { id, estado_stock: effectiveStockState(product, ahora) };
    });
  }

  /**
   * Listado administrativo con resumen de inventario y protección de costo por rol.
   */
  async listarAdmin(filtros = {}, rol = 'admin') {
    const { q, tipo, limite, cursor } = filtros;
    const query = {};

    if (q && q.trim()) {
      query.$or = [
        { titulo: { $regex: q.trim(), $options: 'i' } },
        { sku: { $regex: q.trim(), $options: 'i' } },
      ];
    }

    if (tipo) {
      const parts = tipo.split(',').map((t) => t.trim()).filter(Boolean);
      const objIds = parts.filter((p) => mongoose.isValidObjectId(p));
      const slugs = parts.filter((p) => !mongoose.isValidObjectId(p));
      const types = await GarmentType.find({
        $or: [{ _id: { $in: objIds } }, { slug: { $in: slugs } }],
      }).select('_id').lean();
      query.tipo_id = { $in: types.map((t) => t._id) };
    }

    const [{ datos, siguiente_cursor }, total, todos] = await Promise.all([
      findAdminPage(query, { cursor, tamano: pageSize(limite), rol }),
      Product.countDocuments(query),
      Product.find({}, { precio: 1, estado_stock: 1, reservado_hasta: 1 }).lean(),
    ]);

    const ahora = new Date();
    const visibles = datos.map((item) => forRole({ ...item, estado_stock: effectiveStockState(item, ahora) }, rol));
    const items = rol === 'admin' ? visibles.map(withReservationOrder) : visibles;

    const counts = { disponible: 0, reservada: 0, vendida: 0 };
    let unsoldValue = 0;
    todos.forEach((p) => {
      const s = effectiveStockState(p, ahora);
      counts[s] = (counts[s] || 0) + 1;
      if (s !== 'vendida') {
        unsoldValue += Number(p.precio) || 0;
      }
    });

    const resumen = {
      total: todos.length,
      disponibles: counts.disponible,
      reservadas: counts.reservada,
      agotados: counts.vendida,
      valor_inventario: unsoldValue,
    };

    return {
      items,
      total,
      siguiente_cursor,
      resumen,
    };
  }

  async obtenerAdmin(id, rol = 'admin') {
    if (!mongoose.isValidObjectId(id)) {
      throw AppError.notFound('Prenda no encontrada');
    }

    const prenda = await Product.findById(id)
      .select(costProjection(rol))
      .populate('estilo_id', 'nombre slug')
      .populate('coleccion_id', 'nombre slug')
      .populate('tipo_id', 'nombre slug')
      .lean();

    if (!prenda) {
      throw AppError.notFound('Prenda no encontrada');
    }

    return forRole({ ...prenda, estado_stock: effectiveStockState(prenda) }, rol);
  }

  async crear(datos, archivos = [], rol = 'admin') {
    const coleccion = await Coleccion.findById(datos.coleccion_id).lean();
    if (!coleccion) {
      throw AppError.badRequest('La coleccion seleccionada no existe');
    }

    const tipo = await GarmentType.findById(datos.tipo_id).lean();
    if (!tipo) {
      throw AppError.badRequest('El tipo de prenda seleccionado no existe');
    }

    let sku = datos.sku;
    if (!sku) {
      const highest = await Product.findOne({ sku: /^VTZ-\d+$/ }).sort({ sku: -1 }).select('sku').lean();
      let nextNum = 1;
      if (highest?.sku) {
        const m = highest.sku.match(/^VTZ-(\d+)$/);
        if (m) nextNum = parseInt(m[1], 10) + 1;
      }
      sku = `VTZ-${String(nextNum).padStart(4, '0')}`;
    }

    const slug = datos.slug || `${slugify(datos.titulo)}-${sku.toLowerCase()}`;

    const imagenesPublicIds = [];
    for (const archivo of archivos) {
      const publicId = await this.subirImagen(archivo);
      imagenesPublicIds.push(publicId);
    }

    if (datos.imagenes && Array.isArray(datos.imagenes)) {
      imagenesPublicIds.push(...datos.imagenes);
    }

    const safeData = { ...datos };
    delete safeData.estado_stock;
    delete safeData.reservado_hasta;
    delete safeData.reservado_orden;
    if (rol !== 'admin') {
      delete safeData.costo;
    }

    const ahora = new Date();
    let fechaPublicacion = null;
    if (safeData.estado_publicacion === 'publicada') {
      fechaPublicacion = safeData.fecha_publicacion ? new Date(safeData.fecha_publicacion) : ahora;
    }

    const prenda = new Product({
      ...safeData,
      sku,
      slug,
      estilo_id: coleccion.estilo_id,
      imagenes: imagenesPublicIds,
      estado_stock: 'disponible',
      fecha_publicacion: fechaPublicacion,
      costo: rol === 'admin' ? (safeData.costo ?? null) : null,
    });

    await prenda.save();
    if (isPublished(prenda)) IndexNowService.notifyProductsChanged([prenda._id]);

    return forRole(prenda.toObject(), rol);
  }

  async editar(id, datos, archivos = [], rol = 'admin') {
    if (!mongoose.isValidObjectId(id)) {
      throw AppError.notFound('Prenda no encontrada');
    }

    const prenda = await Product.findById(id).select(costProjection(rol));
    if (!prenda) {
      throw AppError.notFound('Prenda no encontrada');
    }

    if (datos.coleccion_id && datos.coleccion_id.toString() !== prenda.coleccion_id.toString()) {
      const coleccion = await Coleccion.findById(datos.coleccion_id).lean();
      if (!coleccion) {
        throw AppError.badRequest('La coleccion seleccionada no existe');
      }
      prenda.estilo_id = coleccion.estilo_id;
    }

    if (archivos.length > 0) {
      const nuevasImagenes = [];
      for (const archivo of archivos) {
        const publicId = await this.subirImagen(archivo);
        nuevasImagenes.push(publicId);
      }
      prenda.imagenes = [...prenda.imagenes, ...nuevasImagenes];
    }

    const wasPublished = isPublished(prenda);
    if (
      datos.estado_publicacion === 'publicada'
      && prenda.estado_publicacion !== 'publicada'
    ) {
      prenda.fecha_publicacion = new Date();
    }

    const camposPermitidos = [
      'titulo',
      'descripcion',
      'precio',
      'talla_etiqueta',
      'medidas_cm',
      'condicion',
      'detalles_uso',
      'destacado',
      'estado_publicacion',
      'publicar_en',
      'coleccion_id',
      'tipo_id',
    ];

    if (rol === 'admin' && datos.costo !== undefined) {
      prenda.costo = datos.costo;
    }

    camposPermitidos.forEach((campo) => {
      if (datos[campo] !== undefined) {
        prenda[campo] = datos[campo];
      }
    });

    if (datos.imagenes && Array.isArray(datos.imagenes)) {
      prenda.imagenes = datos.imagenes;
    }

    await prenda.save();
    // Despublicar también cambia la URL pública: el buscador debe enterarse de que ya no existe.
    if (wasPublished || isPublished(prenda)) IndexNowService.notifyProductsChanged([prenda._id]);

    return forRole(prenda.toObject(), rol);
  }

  async eliminar(id) {
    if (!mongoose.isValidObjectId(id)) {
      throw AppError.notFound('Prenda no encontrada');
    }

    const prenda = await Product.findById(id);
    if (!prenda) {
      throw AppError.notFound('Prenda no encontrada');
    }

    const enPedido = await Order.exists({ 'items.product_id': id });
    if (enPedido) {
      throw AppError.conflict('La prenda está en un pedido y no se puede eliminar');
    }

    await Product.findByIdAndDelete(id);
    if (isPublished(prenda)) IndexNowService.notifyProductsChanged([prenda._id]);
    return true;
  }

  async subirImagen(archivo) {
    if (!archivo || !archivo.buffer) {
      throw AppError.badRequest('Archivo requerido');
    }
    const { public_id: publicId } = await uploadToCloudinary(archivo.buffer, { folder: MEDIA_FOLDERS.products });
    return publicId;
  }
}

export default new ProductoService();

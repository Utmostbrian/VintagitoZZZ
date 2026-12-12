import { MERCHANT_POLICIES_BLOCK, SiteContent, SocialLink, Product } from '@vintagitozzz/database';
import config from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { MEDIA_FOLDERS, uploadToCloudinary } from './mediaStorage.js';
import WhatsAppService from './WhatsAppService.js';

// envio y devoluciones solo existen en el bloque politicas_comerciales; en el resto quedan fuera del JSON.
const blockContent = (doc) => ({
  cloudinary_public_id: doc.cloudinary_public_id,
  texto_alternativo: doc.texto_alternativo,
  titulo: doc.titulo,
  subtitulo: doc.subtitulo,
  texto: doc.texto,
  secciones: doc.secciones,
  llamado: doc.llamado,
  envio: doc.envio,
  devoluciones: doc.devoluciones,
});

class SitioService {
  /**
   * Respuesta pública completa de GET /api/sitio según contrato del frontend.
   */
  async obtener() {
    const [docs, redes] = await Promise.all([
      SiteContent.find().lean(),
      SocialLink.find({ visible: true }).sort({ orden: 1 }).lean(),
    ]);

    const bloques = {};
    let marcas = [];
    let categorias_portada = [];
    let colecciones_portada = [];

    for (const doc of docs) {
      if (doc.bloque === 'marcas') {
        marcas = doc.items || [];
      } else if (doc.bloque === 'categorias_portada') {
        categorias_portada = doc.items || [];
      } else if (doc.bloque === 'colecciones_portada') {
        colecciones_portada = doc.items || [];
      } else {
        bloques[doc.bloque] = blockContent(doc);
      }
    }

    return {
      moneda: config.CURRENCY_CODE,
      whatsapp_url: WhatsAppService.construirEnlaceChat(),
      bloques,
      marcas: [...marcas].sort((a, b) => (a.orden || 0) - (b.orden || 0)),
      categorias_portada: [...categorias_portada].sort((a, b) => (a.orden || 0) - (b.orden || 0)),
      colecciones_portada: colecciones_portada
        .filter((card) => card.visible !== false)
        .sort((a, b) => (a.orden || 0) - (b.orden || 0)),
      perfiles: redes.map((p) => ({
        _id: p._id.toString(),
        plataforma: p.plataforma,
        usuario: p.usuario,
        url: p.url,
        lema: p.lema || '',
        visible: p.visible,
        orden: p.orden,
        captura: p.captura ?? null,
      })),
    };
  }

  /**
   * Vista administrativa de Mi página (P-14).
   */
  async obtenerAdmin() {
    const docs = await SiteContent.find().lean();
    const bloques = {};
    let marcas = [];
    let colecciones_portada = [];

    for (const doc of docs) {
      if (doc.bloque === 'marcas') {
        marcas = doc.items || [];
      } else if (doc.bloque === 'colecciones_portada') {
        colecciones_portada = doc.items || [];
      } else if (doc.bloque !== 'categorias_portada') {
        bloques[doc.bloque] = blockContent(doc);
      }
    }

    return {
      bloques,
      limites_portada: { colecciones: config.COVER_MAX_COLLECTIONS, destacados: config.COVER_MAX_FEATURED },
      marcas: [...marcas].sort((a, b) => (a.orden || 0) - (b.orden || 0)),
      colecciones_portada: [...colecciones_portada].sort((a, b) => (a.orden || 0) - (b.orden || 0)),
    };
  }

  /**
   * Actualiza el contenido editable de la portada (marcas, colecciones de portada y prendas destacadas)
   * y las políticas comerciales de envío y devoluciones.
   */
  async editarAdmin(datos) {
    const { marcas, colecciones_portada, destacados, politicas_comerciales } = datos;

    // Llega validado por editarSitioSchema: solo envio y devoluciones; null quita la política.
    if (politicas_comerciales) {
      const filter = { bloque: MERCHANT_POLICIES_BLOCK };
      await SiteContent.updateOne(filter, { $set: politicas_comerciales }, { upsert: true });
    }

    if (marcas && Array.isArray(marcas)) {
      const marcasConOrden = marcas.map((m, idx) => ({
        ...m,
        orden: idx + 1,
      }));
      await SiteContent.findOneAndUpdate(
        { bloque: 'marcas' },
        { $set: { items: marcasConOrden } },
        { upsert: true, returnDocument: 'after' },
      );
    }

    if (colecciones_portada && Array.isArray(colecciones_portada)) {
      const limit = config.COVER_MAX_COLLECTIONS;
      if (colecciones_portada.length > limit) {
        throw AppError.unprocessable(`La portada admite hasta ${limit} colecciones`, [{ campo: 'colecciones_portada', mensaje: `Máximo ${limit} colecciones` }]);
      }
      const coleccionesConOrden = colecciones_portada.map((c, idx) => ({
        ...c,
        orden: idx + 1,
      }));
      await SiteContent.findOneAndUpdate(
        { bloque: 'colecciones_portada' },
        { $set: { items: coleccionesConOrden } },
        { upsert: true, returnDocument: 'after' },
      );
    }

    if (destacados && Array.isArray(destacados)) {
      const limit = config.COVER_MAX_FEATURED;
      if (destacados.length > limit) {
        throw AppError.unprocessable(`La portada admite hasta ${limit} prendas destacadas`, [{ campo: 'destacados', mensaje: `Máximo ${limit} destacados` }]);
      }
      const productIds = destacados.map((d) => d.product_id).filter(Boolean);
      // Limpia los que ya no están destacados
      await Product.updateMany(
        { '_id': { $nin: productIds }, 'destacado.orden': { $exists: true } },
        { $set: { destacado: null } },
      );

      const ahora = new Date();
      for (let i = 0; i < destacados.length; i++) {
        const item = destacados[i];
        if (item.product_id) {
          await Product.findByIdAndUpdate(item.product_id, {
            $set: {
              destacado: {
                desde: item.desde ? new Date(item.desde) : ahora,
                hasta: item.hasta ? new Date(item.hasta) : null,
                orden: i + 1,
              },
            },
          });
        }
      }
    }

    return this.obtenerAdmin();
  }

  // Recibe archivo (o imagen) y texto alternativo para un bloque de imagen del sitio
  async cambiarImagen(bloque, archivo, textoAlternativo, usuarioId) {
    if (!archivo || !archivo.buffer) {
      throw AppError.badRequest('Archivo de imagen requerido');
    }

    if (!textoAlternativo || !textoAlternativo.trim()) {
      throw AppError.badRequest('El texto alternativo es obligatorio para la accesibilidad');
    }

    const resultado = await uploadToCloudinary(archivo.buffer, { folder: MEDIA_FOLDERS.site });

    const doc = await SiteContent.findOneAndUpdate(
      { bloque },
      {
        $set: {
          cloudinary_public_id: resultado.public_id,
          texto_alternativo: textoAlternativo.trim(),
          actualizado_por: usuarioId,
        },
      },
      { upsert: true, returnDocument: 'after' },
    );

    return {
      bloque,
      cloudinary_public_id: doc.cloudinary_public_id,
      texto_alternativo: doc.texto_alternativo,
    };
  }
}

export default new SitioService();

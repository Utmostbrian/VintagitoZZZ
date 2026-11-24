import { ProductoService } from '../services/ProductoService.js';
import { Style } from '../models/Style.js';
import { Collection } from '../models/Collection.js';
import { GarmentType } from '../models/GarmentType.js';
import { uploadPublicImage } from '../utils/cloudinaryHelper.js';
import { slugify } from '../utils/slugify.js';
import { ConflictError, NotFoundError } from '../errors/index.js';

export class CatalogController {
  // --- PÚBLICO ---
  static async listarEstilos(req, res, next) {
    try {
      const estilos = await Style.find({ activo: true }).sort({ orden: 1 }).lean();
      const colecciones = await Collection.find({ activa: true }).sort({ orden: 1 }).lean();

      const resultado = estilos.map(est => ({
        ...est,
        colecciones: colecciones.filter(col => col.estilo_id.toString() === est._id.toString())
      }));

      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }

  static async listarTipos(req, res, next) {
    try {
      const tipos = await GarmentType.find({ activo: true }).sort({ orden: 1 }).lean();
      res.status(200).json(tipos);
    } catch (error) {
      next(error);
    }
  }

  static async listarProductos(req, res, next) {
    try {
      const respuesta = await ProductoService.listar(req.query, req.user?.rol);
      res.status(200).json(respuesta);
    } catch (error) {
      next(error);
    }
  }

  static async listarDestacados(req, res, next) {
    try {
      const destacados = await ProductoService.listarDestacados();
      res.status(200).json(destacados);
    } catch (error) {
      next(error);
    }
  }

  static async obtenerProducto(req, res, next) {
    try {
      const producto = await ProductoService.obtener(req.params.id, req.user?.rol);
      res.status(200).json(producto);
    } catch (error) {
      next(error);
    }
  }

  static async verificarDisponibilidad(req, res, next) {
    try {
      const disponibilidad = await ProductoService.verificarDisponibilidad(req.body.ids);
      res.status(200).json(disponibilidad);
    } catch (error) {
      next(error);
    }
  }

  // --- ADMINISTRATIVO (INVENTARIO: ADMIN Y CURADOR) ---
  static async crearProducto(req, res, next) {
    try {
      const datos = { ...req.body };

      // Parsear campos que vengan serializados como JSON si vienen por multipart/form-data
      if (typeof datos.medidas_cm === 'string') {
        try { datos.medidas_cm = JSON.parse(datos.medidas_cm); } catch (e) {}
      }
      if (typeof datos.destacado === 'string') {
        try { datos.destacado = JSON.parse(datos.destacado); } catch (e) {}
      }

      // Procesar imágenes subidas a Cloudinary
      if (req.files && req.files.length > 0) {
        const publicIds = [];
        for (const file of req.files) {
          const result = await uploadPublicImage(file.buffer, 'products');
          publicIds.push(result.public_id);
        }
        datos.imagenes = publicIds;
      }

      const nuevo = await ProductoService.crear(datos, req.user.rol);
      res.status(201).json(nuevo);
    } catch (error) {
      next(error);
    }
  }

  static async editarProducto(req, res, next) {
    try {
      const datos = { ...req.body };

      if (typeof datos.medidas_cm === 'string') {
        try { datos.medidas_cm = JSON.parse(datos.medidas_cm); } catch (e) {}
      }
      if (typeof datos.destacado === 'string') {
        try { datos.destacado = JSON.parse(datos.destacado); } catch (e) {}
      }

      // Si se enviaron nuevas fotos, subirlas y añadirlas
      if (req.files && req.files.length > 0) {
        const publicIds = [];
        for (const file of req.files) {
          const result = await uploadPublicImage(file.buffer, 'products');
          publicIds.push(result.public_id);
        }
        if (datos.imagenes && Array.isArray(datos.imagenes)) {
          datos.imagenes = [...datos.imagenes, ...publicIds];
        } else {
          datos.imagenes = publicIds;
        }
      }

      const actualizado = await ProductoService.editar(req.params.id, datos, req.user.rol);
      res.status(200).json(actualizado);
    } catch (error) {
      next(error);
    }
  }

  static async eliminarProducto(req, res, next) {
    try {
      const resultado = await ProductoService.eliminar(req.params.id);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }

  // --- GESTIÓN DE TAXONOMÍAS ---
  static async crearEstilo(req, res, next) {
    try {
      const datos = req.body;
      if (!datos.slug) {
        datos.slug = slugify(datos.nombre);
      }
      const nuevo = await Style.create(datos);
      res.status(201).json(nuevo);
    } catch (error) {
      next(error);
    }
  }

  static async editarEstilo(req, res, next) {
    try {
      const estilo = await Style.findById(req.params.id);
      if (!estilo) throw new NotFoundError('Estilo no encontrado');

      const datos = req.body;
      if (datos.nombre && datos.nombre !== estilo.nombre) {
        const nuevoSlug = slugify(datos.nombre);
        if (nuevoSlug !== estilo.slug) {
          estilo.slugs_previos.push(estilo.slug);
          estilo.slug = nuevoSlug;
        }
      }

      Object.assign(estilo, datos);
      await estilo.save();
      res.status(200).json(estilo);
    } catch (error) {
      next(error);
    }
  }

  static async eliminarEstilo(req, res, next) {
    try {
      const { id } = req.params;
      const coleccionesAsociadas = await Collection.countDocuments({ estilo_id: id });
      if (coleccionesAsociadas > 0) {
        throw new ConflictError('No se puede eliminar un estilo con colecciones asociadas');
      }
      await Style.findByIdAndDelete(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  static async crearColeccion(req, res, next) {
    try {
      const datos = req.body;
      if (!datos.slug) {
        datos.slug = slugify(datos.nombre);
      }
      const nueva = await Collection.create(datos);
      res.status(201).json(nueva);
    } catch (error) {
      next(error);
    }
  }

  static async editarColeccion(req, res, next) {
    try {
      const coleccion = await Collection.findById(req.params.id);
      if (!coleccion) throw new NotFoundError('Colección no encontrada');

      const datos = req.body;
      if (datos.nombre && datos.nombre !== coleccion.nombre) {
        const nuevoSlug = slugify(datos.nombre);
        if (nuevoSlug !== coleccion.slug) {
          coleccion.slugs_previos.push(coleccion.slug);
          coleccion.slug = nuevoSlug;
        }
      }

      // Si cambia el estilo de la colección, actualizar el estilo de sus prendas (D-04)
      if (datos.estilo_id && datos.estilo_id.toString() !== coleccion.estilo_id.toString()) {
        const { Product } = await import('../models/Product.js');
        await Product.updateMany(
          { coleccion_id: coleccion._id },
          { $set: { estilo_id: datos.estilo_id } }
        );
      }

      Object.assign(coleccion, datos);
      await coleccion.save();
      res.status(200).json(coleccion);
    } catch (error) {
      next(error);
    }
  }

  static async eliminarColeccion(req, res, next) {
    try {
      const { id } = req.params;
      const { Product } = await import('../models/Product.js');
      const prendasAsociadas = await Product.countDocuments({ coleccion_id: id });
      if (prendasAsociadas > 0) {
        throw new ConflictError('No se puede eliminar una colección con prendas asociadas');
      }
      await Collection.findByIdAndDelete(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  static async crearTipo(req, res, next) {
    try {
      const datos = req.body;
      if (!datos.slug) datos.slug = slugify(datos.nombre);
      const nuevo = await GarmentType.create(datos);
      res.status(201).json(nuevo);
    } catch (error) {
      next(error);
    }
  }

  static async editarTipo(req, res, next) {
    try {
      const tipo = await GarmentType.findById(req.params.id);
      if (!tipo) throw new NotFoundError('Tipo de prenda no encontrado');
      if (req.body.nombre && req.body.nombre !== tipo.nombre) {
        tipo.slug = slugify(req.body.nombre);
      }
      Object.assign(tipo, req.body);
      await tipo.save();
      res.status(200).json(tipo);
    } catch (error) {
      next(error);
    }
  }

  static async eliminarTipo(req, res, next) {
    try {
      const { id } = req.params;
      const { Product } = await import('../models/Product.js');
      const prendasAsociadas = await Product.countDocuments({ tipo_id: id });
      if (prendasAsociadas > 0) {
        throw new ConflictError('No se puede eliminar un tipo de prenda en uso');
      }
      await GarmentType.findByIdAndDelete(id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

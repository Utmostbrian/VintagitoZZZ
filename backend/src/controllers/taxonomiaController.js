import { Style, Coleccion, GarmentType, Product } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import { slugify } from '../utils/slugify.js';

export async function listarEstilos(req, res, next) {
  try {
    const estilos = await Style.find({ activo: true })
      .sort({ orden: 1 })
      .lean();

    const estiloIds = estilos.map((e) => e._id);
    const colecciones = await Coleccion.find({
      estilo_id: { $in: estiloIds },
      activa: true,
    })
      .sort({ orden: 1 })
      .lean();

    const resultado = estilos.map((estilo) => ({
      ...estilo,
      colecciones: colecciones.filter(
        (c) => c.estilo_id.toString() === estilo._id.toString(),
      ),
    }));

    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function listarEstilosAdmin(req, res, next) {
  try {
    const estilos = await Style.find().sort({ orden: 1 }).lean();
    res.status(200).json(estilos);
  } catch (error) {
    next(error);
  }
}

export async function listarColeccionesAdmin(req, res, next) {
  try {
    const colecciones = await Coleccion.find().sort({ orden: 1 }).populate('estilo_id', 'nombre slug').lean();
    res.status(200).json(colecciones);
  } catch (error) {
    next(error);
  }
}

export async function listarTipos(req, res, next) {
  try {
    const tipos = await GarmentType.find().sort({ orden: 1 }).lean();
    res.status(200).json(tipos);
  } catch (error) {
    next(error);
  }
}

export async function listarTiposAdmin(req, res, next) {
  try {
    const tipos = await GarmentType.find().sort({ orden: 1 }).lean();
    res.status(200).json(tipos);
  } catch (error) {
    next(error);
  }
}

export async function crearEstilo(req, res, next) {
  try {
    const datos = { ...req.body };
    if (!datos.nombre?.trim()) {
      throw AppError.validation('El nombre es obligatorio', [{ campo: 'nombre', mensaje: 'El nombre es obligatorio' }]);
    }
    if (!datos.slug) {
      datos.slug = slugify(datos.nombre);
    }
    const existe = await Style.exists({ slug: datos.slug });
    if (existe) {
      throw AppError.conflict('Ya existe un estilo con ese nombre');
    }
    if (datos.orden === undefined) {
      datos.orden = (await Style.countDocuments()) + 1;
    }
    const nuevo = new Style(datos);
    await nuevo.save();
    res.status(201).json(nuevo);
  } catch (error) {
    next(error);
  }
}

// RF-16: el slug anterior sigue resolviendo y el SEO lo redirige con 301 al nuevo.
function keepPreviousSlug(taxonomy, newSlug) {
  if (newSlug && newSlug !== taxonomy.slug) taxonomy.slugs_previos.push(taxonomy.slug);
}

export async function editarEstilo(req, res, next) {
  try {
    const estilo = await Style.findById(req.params.id);
    if (!estilo) throw AppError.notFound('Estilo no encontrado');

    keepPreviousSlug(estilo, req.body.slug);
    Object.assign(estilo, req.body);
    await estilo.save();
    res.status(200).json(estilo);
  } catch (error) {
    next(error);
  }
}

export async function eliminarEstilo(req, res, next) {
  try {
    const [tienePrendas, tieneColecciones] = await Promise.all([
      Product.exists({ estilo_id: req.params.id }),
      Coleccion.exists({ estilo_id: req.params.id }),
    ]);

    if (tienePrendas || tieneColecciones) {
      throw AppError.conflict('No se puede eliminar un estilo con colecciones o prendas asociadas');
    }

    const eliminado = await Style.findByIdAndDelete(req.params.id);
    if (!eliminado) throw AppError.notFound('Estilo no encontrado');
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function crearColeccion(req, res, next) {
  try {
    const datos = { ...req.body };
    if (!datos.nombre?.trim()) {
      throw AppError.validation('El nombre es obligatorio', [{ campo: 'nombre', mensaje: 'El nombre es obligatorio' }]);
    }
    if (!datos.estilo_id) {
      throw AppError.validation('El estilo es obligatorio', [{ campo: 'estilo_id', mensaje: 'El estilo es obligatorio' }]);
    }
    const estiloExiste = await Style.exists({ _id: datos.estilo_id });
    if (!estiloExiste) {
      throw AppError.badRequest('El estilo seleccionado no existe');
    }
    if (!datos.slug) {
      datos.slug = slugify(datos.nombre);
    }
    const existe = await Coleccion.exists({ slug: datos.slug });
    if (existe) {
      throw AppError.conflict('Ya existe una colección con ese nombre');
    }
    if (datos.orden === undefined) {
      datos.orden = (await Coleccion.countDocuments()) + 1;
    }
    const nueva = new Coleccion(datos);
    await nueva.save();
    res.status(201).json(nueva);
  } catch (error) {
    next(error);
  }
}

export async function editarColeccion(req, res, next) {
  try {
    const col = await Coleccion.findById(req.params.id);
    if (!col) throw AppError.notFound('Coleccion no encontrada');

    if (req.body.estilo_id && req.body.estilo_id.toString() !== col.estilo_id.toString()) {
      const estiloExiste = await Style.exists({ _id: req.body.estilo_id });
      if (!estiloExiste) throw AppError.badRequest('El estilo seleccionado no existe');
      col.estilo_id = req.body.estilo_id;
      // D-04: Mover una colección actualiza el estilo_id copiado en todas sus prendas
      await Product.updateMany({ coleccion_id: req.params.id }, { estilo_id: req.body.estilo_id });
    }

    keepPreviousSlug(col, req.body.slug);
    Object.assign(col, req.body);
    await col.save();
    res.status(200).json(col);
  } catch (error) {
    next(error);
  }
}

export async function eliminarColeccion(req, res, next) {
  try {
    const tienePrendas = await Product.exists({ coleccion_id: req.params.id });
    if (tienePrendas) {
      throw AppError.conflict('No se puede eliminar una coleccion con prendas asociadas');
    }

    const eliminada = await Coleccion.findByIdAndDelete(req.params.id);
    if (!eliminada) throw AppError.notFound('Coleccion no encontrada');
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function crearTipo(req, res, next) {
  try {
    const datos = { ...req.body };
    if (!datos.nombre?.trim()) {
      throw AppError.validation('El nombre es obligatorio', [{ campo: 'nombre', mensaje: 'El nombre es obligatorio' }]);
    }
    if (!datos.slug) {
      datos.slug = slugify(datos.nombre);
    }
    const existe = await GarmentType.exists({ slug: datos.slug });
    if (existe) {
      throw AppError.conflict('Ya existe un tipo de prenda con ese nombre');
    }
    if (datos.orden === undefined) {
      datos.orden = (await GarmentType.countDocuments()) + 1;
    }
    const nuevo = new GarmentType(datos);
    await nuevo.save();
    res.status(201).json(nuevo);
  } catch (error) {
    next(error);
  }
}

export async function editarTipo(req, res, next) {
  try {
    const tipo = await GarmentType.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    if (!tipo) throw AppError.notFound('Tipo de prenda no encontrado');
    res.status(200).json(tipo);
  } catch (error) {
    next(error);
  }
}

export async function eliminarTipo(req, res, next) {
  try {
    const tienePrendas = await Product.exists({ tipo_id: req.params.id });
    if (tienePrendas) {
      throw AppError.conflict('No se puede eliminar un tipo con prendas asociadas');
    }

    const eliminado = await GarmentType.findByIdAndDelete(req.params.id);
    if (!eliminado) throw AppError.notFound('Tipo de prenda no encontrado');
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

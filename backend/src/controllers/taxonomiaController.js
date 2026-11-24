import { Style, Collection, GarmentType, Product } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

export async function listarEstilos(req, res, next) {
  try {
    const estilos = await Style.find({ activo: true })
      .sort({ orden: 1 })
      .lean();

    const estiloIds = estilos.map((e) => e._id);
    const colecciones = await Collection.find({
      estilo_id: { $in: estiloIds },
      activa: true,
    })
      .sort({ orden: 1 })
      .lean();

    const resultado = estilos.map((estilo) => ({
      ...estilo,
      colecciones: colecciones.filter(
        (c) => c.estilo_id.toString() === estilo._id.toString()
      ),
    }));

    res.status(200).json(resultado);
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

export async function crearEstilo(req, res, next) {
  try {
    const nuevo = new Style(req.body);
    await nuevo.save();
    res.status(201).json(nuevo);
  } catch (error) {
    next(error);
  }
}

export async function editarEstilo(req, res, next) {
  try {
    const estilo = await Style.findById(req.params.id);
    if (!estilo) throw AppError.notFound('Estilo no encontrado');

    if (req.body.slug && req.body.slug !== estilo.slug) {
      estilo.slugs_previos.push(estilo.slug);
    }

    Object.assign(estilo, req.body);
    await estilo.save();
    res.status(200).json(estilo);
  } catch (error) {
    next(error);
  }
}

export async function eliminarEstilo(req, res, next) {
  try {
    const tienePrendas = await Product.exists({ estilo_id: req.params.id });
    if (tienePrendas) {
      throw AppError.conflict('No se puede eliminar un estilo que contiene prendas asociadas');
    }

    await Style.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function crearColeccion(req, res, next) {
  try {
    const nueva = new Collection(req.body);
    await nueva.save();
    res.status(201).json(nueva);
  } catch (error) {
    next(error);
  }
}

export async function editarColeccion(req, res, next) {
  try {
    const col = await Collection.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!col) throw AppError.notFound('Coleccion no encontrada');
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

    await Collection.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function crearTipo(req, res, next) {
  try {
    const nuevo = new GarmentType(req.body);
    await nuevo.save();
    res.status(201).json(nuevo);
  } catch (error) {
    next(error);
  }
}

export async function editarTipo(req, res, next) {
  try {
    const tipo = await GarmentType.findByIdAndUpdate(req.params.id, req.body, { new: true });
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

    await GarmentType.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

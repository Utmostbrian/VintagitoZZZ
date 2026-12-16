import { ProductoService, VentaManualService } from '../services/index.js';

export async function listar(req, res, next) {
  try {
    const resultado = await ProductoService.listar(req.query);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function obtener(req, res, next) {
  try {
    const prenda = await ProductoService.obtener(req.params.id);
    res.status(200).json(prenda);
  } catch (error) {
    next(error);
  }
}

export async function listarDestacados(req, res, next) {
  try {
    const prendas = await ProductoService.listarDestacados();
    res.status(200).json(prendas);
  } catch (error) {
    next(error);
  }
}

export async function verificarDisponibilidad(req, res, next) {
  try {
    const { ids } = req.body;
    const disponibilidad = await ProductoService.verificarDisponibilidad(ids);
    res.status(200).json(disponibilidad);
  } catch (error) {
    next(error);
  }
}

export async function listarAdmin(req, res, next) {
  try {
    const rol = req.user?.rol || 'admin';
    const resultado = await ProductoService.listarAdmin(req.query, rol);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function cambiarEstadoStock(req, res, next) {
  try {
    const resultado = await VentaManualService.cambiarEstado(req.params.id, req.body.estado_stock, req.user.id);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function obtenerAdmin(req, res, next) {
  try {
    const rol = req.user?.rol || 'admin';
    const prenda = await ProductoService.obtenerAdmin(req.params.id, rol);
    res.status(200).json(prenda);
  } catch (error) {
    next(error);
  }
}

export async function crear(req, res, next) {
  try {
    const archivos = req.files || (req.file ? [req.file] : []);
    const rol = req.user?.rol || 'admin';
    const prenda = await ProductoService.crear(req.body, archivos, rol);
    res.status(201).json(prenda);
  } catch (error) {
    next(error);
  }
}

export async function editar(req, res, next) {
  try {
    const archivos = req.files || (req.file ? [req.file] : []);
    const rol = req.user?.rol || 'admin';
    const prenda = await ProductoService.editar(req.params.id, req.body, archivos, rol);
    res.status(200).json(prenda);
  } catch (error) {
    next(error);
  }
}

export async function eliminar(req, res, next) {
  try {
    await ProductoService.eliminar(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function subirImagen(req, res, next) {
  try {
    const publicId = await ProductoService.subirImagen(req.file);
    res.status(201).json({ public_id: publicId });
  } catch (error) {
    next(error);
  }
}

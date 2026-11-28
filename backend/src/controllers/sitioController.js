import { SitioService } from '../services/index.js';

export async function obtener(req, res, next) {
  try {
    const contenido = await SitioService.obtener();
    res.status(200).json(contenido);
  } catch (error) {
    next(error);
  }
}

export async function obtenerAdmin(req, res, next) {
  try {
    const contenido = await SitioService.obtenerAdmin();
    res.status(200).json(contenido);
  } catch (error) {
    next(error);
  }
}

export async function editarAdmin(req, res, next) {
  try {
    const actualizado = await SitioService.editarAdmin(req.body);
    res.status(200).json(actualizado);
  } catch (error) {
    next(error);
  }
}

export async function cambiarImagen(req, res, next) {
  try {
    const { bloque } = req.params;
    const { texto_alternativo } = req.body;
    const archivo = req.file;

    const actualizado = await SitioService.cambiarImagen(
      bloque,
      archivo,
      texto_alternativo,
      req.user.id,
    );
    res.status(200).json(actualizado);
  } catch (error) {
    next(error);
  }
}

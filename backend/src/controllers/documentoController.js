import { DocumentoService } from '../services/index.js';

export async function subir(req, res, next) {
  try {
    const nuevo = await DocumentoService.subir(req.file, req.body, req.usuario?.id);
    res.status(201).json(nuevo);
  } catch (error) {
    next(error);
  }
}

export async function listar(req, res, next) {
  try {
    const docs = await DocumentoService.listar(req.query);
    res.status(200).json(docs);
  } catch (error) {
    next(error);
  }
}

export async function descargar(req, res, next) {
  try {
    const resultado = await DocumentoService.generarUrlFirmada(req.params.id);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

export async function eliminar(req, res, next) {
  try {
    await DocumentoService.eliminar(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

import { DocumentoService } from '../services/DocumentoService.js';
import { ValidationError } from '../errors/index.js';

export class DocumentController {
  static async subir(req, res, next) {
    try {
      if (!req.file) {
        throw new ValidationError('Debe adjuntar un archivo de documento');
      }

      const metadatos = { ...req.body };
      const doc = await DocumentoService.subir(req.file, metadatos, req.user._id);

      res.status(201).json(doc);
    } catch (error) {
      next(error);
    }
  }

  static async listar(req, res, next) {
    try {
      const documentos = await DocumentoService.listar(req.query);
      res.status(200).json(documentos);
    } catch (error) {
      next(error);
    }
  }

  static async obtenerUrlDescarga(req, res, next) {
    try {
      const firmado = await DocumentoService.generarUrlFirmada(req.params.id);
      res.status(200).json(firmado);
    } catch (error) {
      next(error);
    }
  }

  static async eliminar(req, res, next) {
    try {
      await DocumentoService.eliminar(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

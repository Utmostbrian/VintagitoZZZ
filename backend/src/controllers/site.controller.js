import { SitioService } from '../services/SitioService.js';
import { ValidationError } from '../errors/index.js';

export class SiteController {
  static async obtenerSitio(req, res, next) {
    try {
      const sitio = await SitioService.obtener();
      res.status(200).json(sitio);
    } catch (error) {
      next(error);
    }
  }

  static async cambiarImagenBloque(req, res, next) {
    try {
      const { bloque } = req.params;
      const { texto_alternativo } = req.body;

      if (!req.file) {
        throw new ValidationError('Debe proporcionar un archivo de imagen');
      }

      const contenido = await SitioService.cambiarImagen(
        bloque,
        req.file,
        texto_alternativo,
        req.user._id
      );

      res.status(200).json(contenido);
    } catch (error) {
      next(error);
    }
  }
}

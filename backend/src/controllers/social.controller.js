import { SocialService } from '../services/SocialService.js';
import { SocialPost } from '../models/SocialPost.js';
import { SocialLink } from '../models/SocialLink.js';
import { NotFoundError } from '../errors/index.js';

export class SocialController {
  static async listarPublicacionesPublico(req, res, next) {
    try {
      const posts = await SocialService.listarPublicaciones();
      res.status(200).json(posts);
    } catch (error) {
      next(error);
    }
  }

  static async listarPerfiles(req, res, next) {
    try {
      const perfiles = await SocialLink.find().sort({ orden: 1 }).lean();
      res.status(200).json(perfiles);
    } catch (error) {
      next(error);
    }
  }

  static async crearPerfil(req, res, next) {
    try {
      const nuevo = await SocialService.guardarPerfil(req.body);
      res.status(201).json(nuevo);
    } catch (error) {
      next(error);
    }
  }

  static async editarPerfil(req, res, next) {
    try {
      const actualizado = await SocialService.guardarPerfil(req.body, req.params.id);
      res.status(200).json(actualizado);
    } catch (error) {
      next(error);
    }
  }

  static async eliminarPerfil(req, res, next) {
    try {
      await SocialLink.findByIdAndDelete(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  static async crearPublicacionManual(req, res, next) {
    try {
      const post = await SocialPost.create({ ...req.body, origen: 'manual' });
      res.status(201).json(post);
    } catch (error) {
      next(error);
    }
  }

  static async vincularPrendas(req, res, next) {
    try {
      const post = await SocialService.vincular(req.params.id, req.body.product_ids);
      res.status(200).json(post);
    } catch (error) {
      next(error);
    }
  }

  static async eliminarPublicacion(req, res, next) {
    try {
      const post = await SocialPost.findByIdAndDelete(req.params.id);
      if (!post) throw new NotFoundError('Publicación no encontrada');
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

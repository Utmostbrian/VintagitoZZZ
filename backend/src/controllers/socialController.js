import { SocialService } from '../services/index.js';
import { SocialPost } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';

export async function listarPublicaciones(req, res, next) {
  try {
    const posts = await SocialService.listarPublicaciones();
    res.status(200).json(posts);
  } catch (error) {
    next(error);
  }
}

export async function crearPublicacion(req, res, next) {
  try {
    const nuevo = new SocialPost({ ...req.body, origen: 'manual' });
    await nuevo.save();
    res.status(201).json(nuevo);
  } catch (error) {
    next(error);
  }
}

export async function editarPublicacion(req, res, next) {
  try {
    const pub = await SocialPost.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!pub) throw AppError.notFound('Publicacion no encontrada');
    res.status(200).json(pub);
  } catch (error) {
    next(error);
  }
}

export async function eliminarPublicacion(req, res, next) {
  try {
    await SocialPost.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function vincularPrendas(req, res, next) {
  try {
    const { id } = req.params;
    const { product_ids } = req.body;
    const actualizado = await SocialService.vincular(id, product_ids);
    res.status(200).json(actualizado);
  } catch (error) {
    next(error);
  }
}

export async function listarPerfiles(req, res, next) {
  try {
    // Si la petición viene de una ruta administrativa (/api/admin/...), incluye también los perfiles ocultos
    const esAdmin = req.baseUrl.includes('admin') || req.user?.rol === 'admin';
    const perfiles = await SocialService.listarPerfiles(esAdmin);
    res.status(200).json(perfiles);
  } catch (error) {
    next(error);
  }
}

export async function crearPerfil(req, res, next) {
  try {
    const nuevo = await SocialService.crearPerfil(req.body);
    res.status(201).json(nuevo);
  } catch (error) {
    next(error);
  }
}

export async function editarPerfil(req, res, next) {
  try {
    const editado = await SocialService.editarPerfil(req.params.id, req.body);
    res.status(200).json(editado);
  } catch (error) {
    next(error);
  }
}

export async function eliminarPerfil(req, res, next) {
  try {
    await SocialService.eliminarPerfil(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

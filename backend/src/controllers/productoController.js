import { ProductoService } from '../services/index.js';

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

export async function crear(req, res, next) {
  try {
    const archivos = req.files || [];
    const prenda = await ProductoService.crear(req.body, archivos);
    res.status(201).json(prenda);
  } catch (error) {
    next(error);
  }
}

export async function editar(req, res, next) {
  try {
    const archivos = req.files || [];
    const prenda = await ProductoService.editar(req.params.id, req.body, archivos);
    res.status(200).json(prenda);
  } catch (error) {
    next(error);
  }
}

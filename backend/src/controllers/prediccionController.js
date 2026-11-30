import { PrediccionService } from '../services/index.js';

export async function consultar(req, res, next) {
  try {
    const prediccion = await PrediccionService.consultar();
    res.status(200).json(prediccion);
  } catch (error) {
    next(error);
  }
}

export async function entrenar(req, res, next) {
  try {
    const resultado = await PrediccionService.entrenar({ requestId: req.id });
    res.status(202).json(resultado);
  } catch (error) {
    next(error);
  }
}

import { AsistenteService } from '../services/index.js';

export async function responder(req, res, next) {
  try {
    const { mensaje, historial } = req.body;
    const respuesta = await AsistenteService.responder(mensaje, { historial, requestId: req.id });
    res.status(200).json(respuesta);
  } catch (error) {
    next(error);
  }
}

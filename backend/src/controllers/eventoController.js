import { EventoService } from '../services/index.js';

export async function registrar(req, res, next) {
  try {
    await EventoService.registrar(req.body);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

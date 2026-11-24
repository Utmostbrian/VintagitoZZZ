import { EventoService } from '../services/EventoService.js';

export class EventController {
  static async registrarEvento(req, res, next) {
    try {
      await EventoService.registrar(req.body);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

import { Router } from 'express';
import * as productoController from '../controllers/productoController.js';
import * as pedidoController from '../controllers/pedidoController.js';
import * as taxonomiaController from '../controllers/taxonomiaController.js';
import * as sitioController from '../controllers/sitioController.js';
import * as socialController from '../controllers/socialController.js';
import * as eventoController from '../controllers/eventoController.js';

import { eventsLimiter, ordersLimiter } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';
import { crearPedidoSchema } from '../schemas/pedidoSchemas.js';
import { disponibilidadSchema } from '../schemas/productoSchemas.js';
import { eventoSchema } from '../schemas/eventoSchemas.js';

const router = Router();

router.get('/estilos', taxonomiaController.listarEstilos);
router.get('/tipos', taxonomiaController.listarTipos);

router.get('/productos', productoController.listar);
router.get('/productos/destacados', productoController.listarDestacados);
router.get('/productos/:id', productoController.obtener);
router.post(
  '/productos/disponibilidad',
  validate(disponibilidadSchema),
  productoController.verificarDisponibilidad,
);

router.post(
  '/pedidos',
  ordersLimiter,
  validate(crearPedidoSchema),
  pedidoController.crear,
);

router.get('/sitio', sitioController.obtener);
router.get('/social/publicaciones', socialController.listarPublicaciones);

router.post(
  '/eventos',
  eventsLimiter,
  validate(eventoSchema),
  eventoController.registrar,
);

export default router;

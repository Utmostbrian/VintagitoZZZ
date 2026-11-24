import { Router } from 'express';
import * as productoController from '../controllers/productoController.js';
import * as pedidoController from '../controllers/pedidoController.js';
import * as taxonomiaController from '../controllers/taxonomiaController.js';
import * as sitioController from '../controllers/sitioController.js';
import * as socialController from '../controllers/socialController.js';
import * as eventoController from '../controllers/eventoController.js';

import { limitadorPedidos, limitadorEventos } from '../middlewares/rateLimiter.js';
import { validar, rechazarInyeccionNoSQL } from '../middlewares/validate.js';
import { crearPedidoSchema } from '../schemas/pedidoSchemas.js';
import { disponibilidadSchema } from '../schemas/productoSchemas.js';
import { eventoSchema } from '../schemas/eventoSchemas.js';

const router = Router();

router.use(rechazarInyeccionNoSQL);

// Taxonomias publicas
router.get('/estilos', taxonomiaController.listarEstilos);
router.get('/tipos', taxonomiaController.listarTipos);

// Catalogo de prendas
router.get('/productos', productoController.listar);
router.get('/productos/destacados', productoController.listarDestacados);
router.get('/productos/:id', productoController.obtener);
router.post(
  '/productos/disponibilidad',
  validar(disponibilidadSchema),
  productoController.verificarDisponibilidad
);

// Pedidos y carrito
router.post(
  '/pedidos',
  limitadorPedidos,
  validar(crearPedidoSchema),
  pedidoController.crear
);

// Informacion del sitio y landing
router.get('/sitio', sitioController.obtener);
router.get('/social/publicaciones', socialController.listarPublicaciones);

// Registro de eventos
router.post(
  '/eventos',
  limitadorEventos,
  validar(eventoSchema),
  eventoController.registrar
);

export default router;

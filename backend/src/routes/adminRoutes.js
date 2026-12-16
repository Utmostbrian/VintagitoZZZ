import { Router } from 'express';
import { ROLES } from '@vintagitozzz/database';
import * as productoController from '../controllers/productoController.js';
import * as pedidoController from '../controllers/pedidoController.js';
import * as taxonomiaController from '../controllers/taxonomiaController.js';
import * as clienteController from '../controllers/clienteController.js';
import * as documentoController from '../controllers/documentoController.js';
import * as reporteController from '../controllers/reporteController.js';
import * as prediccionController from '../controllers/prediccionController.js';
import * as asistenteController from '../controllers/asistenteController.js';
import * as socialController from '../controllers/socialController.js';
import * as sitioController from '../controllers/sitioController.js';

import { authenticate, authorize } from '../middlewares/auth.js';
import { assistantLimiter } from '../middlewares/rateLimit.js';
import { validate, validateQuery } from '../middlewares/validate.js';
import { uploadDocument, uploadProductImages, uploadSalesCsv, uploadSingleProductImage, uploadSiteImage } from '../middlewares/upload.js';
import { asistenteSchema } from '../schemas/asistenteSchemas.js';
import { cambiarImagenSchema, editarSitioSchema } from '../schemas/sitioSchemas.js';
import { crearPublicacionSchema, editarPublicacionSchema, vincularPrendasSchema } from '../schemas/socialSchemas.js';
import { cambiarEstadoStockSchema, crearProductoSchema, editarProductoSchema, listarProductosQuerySchema } from '../schemas/productoSchemas.js';
import { cambiarEstadoPedidoSchema, listarPedidosQuerySchema } from '../schemas/pedidoSchemas.js';
import {
  crearColeccionSchema,
  crearEstiloSchema,
  crearTipoSchema,
  editarColeccionSchema,
  editarEstiloSchema,
  editarTipoSchema,
} from '../schemas/taxonomiaSchemas.js';

const staffOnly = authorize(...ROLES);
const adminOnly = authorize('admin');

const router = Router();

router.use(authenticate);

router.get('/productos', staffOnly, validateQuery(listarProductosQuerySchema), productoController.listarAdmin);
router.get('/productos/:id', staffOnly, productoController.obtenerAdmin);
router.post(
  '/productos/imagenes',
  staffOnly,
  uploadSingleProductImage,
  productoController.subirImagen,
);
router.post(
  '/productos',
  staffOnly,
  uploadProductImages,
  validate(crearProductoSchema),
  productoController.crear,
);
router.patch(
  '/productos/:id',
  staffOnly,
  uploadProductImages,
  validate(editarProductoSchema),
  productoController.editar,
);
router.patch('/productos/:id/estado', adminOnly, validate(cambiarEstadoStockSchema), productoController.cambiarEstadoStock);
router.delete('/productos/:id', staffOnly, productoController.eliminar);

router.get('/estilos', staffOnly, taxonomiaController.listarEstilosAdmin);
router.post('/estilos', staffOnly, validate(crearEstiloSchema), taxonomiaController.crearEstilo);
router.patch('/estilos/:id', staffOnly, validate(editarEstiloSchema), taxonomiaController.editarEstilo);
router.delete('/estilos/:id', adminOnly, taxonomiaController.eliminarEstilo);

router.get('/colecciones', staffOnly, taxonomiaController.listarColeccionesAdmin);
router.post('/colecciones', staffOnly, validate(crearColeccionSchema), taxonomiaController.crearColeccion);
router.patch('/colecciones/:id', staffOnly, validate(editarColeccionSchema), taxonomiaController.editarColeccion);
router.delete('/colecciones/:id', adminOnly, taxonomiaController.eliminarColeccion);

router.get('/tipos', staffOnly, taxonomiaController.listarTiposAdmin);
router.post('/tipos', staffOnly, validate(crearTipoSchema), taxonomiaController.crearTipo);
router.patch('/tipos/:id', staffOnly, validate(editarTipoSchema), taxonomiaController.editarTipo);
router.delete('/tipos/:id', adminOnly, taxonomiaController.eliminarTipo);

router.get('/dashboard', adminOnly, reporteController.dashboard);

router.get('/pedidos', adminOnly, validateQuery(listarPedidosQuerySchema), pedidoController.listar);
router.patch('/pedidos/:codigo', adminOnly, validate(cambiarEstadoPedidoSchema), pedidoController.cambiarEstado);

router.get('/clientes', adminOnly, clienteController.listar);
router.get('/clientes/:id', adminOnly, clienteController.obtener);

router.post(
  '/documentos',
  adminOnly,
  uploadDocument,
  documentoController.subir,
);
router.get('/documentos', adminOnly, documentoController.listar);
router.get('/documentos/:id', adminOnly, documentoController.descargar);
router.delete('/documentos/:id', adminOnly, documentoController.eliminar);

router.get('/reportes/:tipo', adminOnly, reporteController.generar);
router.post(
  '/importar/ventas',
  adminOnly,
  uploadSalesCsv,
  reporteController.importarVentas,
);

router.get('/predicciones', adminOnly, prediccionController.consultar);
router.post('/predicciones/entrenar', adminOnly, prediccionController.entrenar);

router.post(
  '/asistente',
  adminOnly,
  assistantLimiter,
  validate(asistenteSchema),
  asistenteController.responder,
);

router.post('/social/publicaciones', adminOnly, validate(crearPublicacionSchema), socialController.crearPublicacion);
router.patch('/social/publicaciones/:id', adminOnly, validate(editarPublicacionSchema), socialController.editarPublicacion);
router.delete('/social/publicaciones/:id', adminOnly, socialController.eliminarPublicacion);
router.post('/social/publicaciones/:id/vincular', adminOnly, validate(vincularPrendasSchema), socialController.vincularPrendas);

router.get('/redes/perfiles', adminOnly, socialController.listarPerfiles);
router.post('/redes/perfiles', adminOnly, socialController.crearPerfil);
router.patch('/redes/perfiles/:id', adminOnly, socialController.editarPerfil);
router.delete('/redes/perfiles/:id', adminOnly, socialController.eliminarPerfil);

router.get('/sitio', adminOnly, sitioController.obtenerAdmin);
router.patch('/sitio', adminOnly, validate(editarSitioSchema), sitioController.editarAdmin);
router.put(
  '/sitio/imagenes/:bloque',
  adminOnly,
  uploadSiteImage,
  validate(cambiarImagenSchema),
  sitioController.cambiarImagen,
);

export default router;

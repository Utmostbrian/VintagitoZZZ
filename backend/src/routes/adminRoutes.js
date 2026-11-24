import { Router } from 'express';
import multer from 'multer';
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

import { autenticar, autorizar } from '../middlewares/auth.js';
import { limitadorAsistente } from '../middlewares/rateLimiter.js';
import { validar, rechazarInyeccionNoSQL } from '../middlewares/validate.js';
import { subirImagenes, subirDocumento } from '../middlewares/upload.js';
import { asistenteSchema } from '../schemas/asistenteSchemas.js';
import { cambiarImagenSchema } from '../schemas/sitioSchemas.js';

const uploadMemory = multer({ storage: multer.memoryStorage() });

const router = Router();

// Todas las rutas de administracion requieren autenticacion
router.use(autenticar);
router.use(rechazarInyeccionNoSQL);

// --- SECCION INVENTARIO (curador y admin) ---
router.post(
  '/productos',
  autorizar('admin', 'curador'),
  subirImagenes,
  productoController.crear
);
router.patch(
  '/productos/:id',
  autorizar('admin', 'curador'),
  subirImagenes,
  productoController.editar
);

// Taxonomias
router.post('/estilos', autorizar('admin', 'curador'), taxonomiaController.crearEstilo);
router.patch('/estilos/:id', autorizar('admin', 'curador'), taxonomiaController.editarEstilo);
router.delete('/estilos/:id', autorizar('admin'), taxonomiaController.eliminarEstilo);

router.post('/colecciones', autorizar('admin', 'curador'), taxonomiaController.crearColeccion);
router.patch('/colecciones/:id', autorizar('admin', 'curador'), taxonomiaController.editarColeccion);
router.delete('/colecciones/:id', autorizar('admin'), taxonomiaController.eliminarColeccion);

router.post('/tipos', autorizar('admin', 'curador'), taxonomiaController.crearTipo);
router.patch('/tipos/:id', autorizar('admin', 'curador'), taxonomiaController.editarTipo);
router.delete('/tipos/:id', autorizar('admin'), taxonomiaController.eliminarTipo);

// --- SECCION DASHBOARD (admin) ---
router.get('/dashboard', autorizar('admin'), reporteController.dashboard);

// --- SECCION FINANZAS (admin) ---
router.get('/pedidos', autorizar('admin'), pedidoController.listar);
router.patch('/pedidos/:codigo', autorizar('admin'), pedidoController.cambiarEstado);

router.get('/clientes', autorizar('admin'), clienteController.listar);
router.get('/clientes/:id', autorizar('admin'), clienteController.obtener);

router.post(
  '/documentos',
  autorizar('admin'),
  subirDocumento,
  documentoController.subir
);
router.get('/documentos', autorizar('admin'), documentoController.listar);
router.get('/documentos/:id', autorizar('admin'), documentoController.descargar);
router.delete('/documentos/:id', autorizar('admin'), documentoController.eliminar);

router.get('/reportes/:tipo', autorizar('admin'), reporteController.generar);
router.post(
  '/importar/ventas',
  autorizar('admin'),
  uploadMemory.single('archivo'),
  reporteController.importarVentas
);

// --- PREDICCIONES (admin) ---
router.get('/predicciones', autorizar('admin'), prediccionController.consultar);
router.post('/predicciones/entrenar', autorizar('admin'), prediccionController.entrenar);

// --- CHAT IA (admin) ---
router.post(
  '/asistente',
  autorizar('admin'),
  limitadorAsistente,
  validar(asistenteSchema),
  asistenteController.responder
);

// --- REDES SOCIALES (admin) ---
router.post('/social/publicaciones', autorizar('admin'), socialController.crearPublicacion);
router.patch('/social/publicaciones/:id', autorizar('admin'), socialController.editarPublicacion);
router.delete('/social/publicaciones/:id', autorizar('admin'), socialController.eliminarPublicacion);
router.post('/social/publicaciones/:id/vincular', autorizar('admin'), socialController.vincularPrendas);

router.get('/redes/perfiles', autorizar('admin'), socialController.listarPerfiles);
router.post('/redes/perfiles', autorizar('admin'), socialController.crearPerfil);
router.patch('/redes/perfiles/:id', autorizar('admin'), socialController.editarPerfil);
router.delete('/redes/perfiles/:id', autorizar('admin'), socialController.eliminarPerfil);

// --- EDITAR PAGINA (admin) ---
router.put(
  '/sitio/imagenes/:bloque',
  autorizar('admin'),
  uploadMemory.single('imagen'),
  validar(cambiarImagenSchema),
  sitioController.cambiarImagen
);

export default router;

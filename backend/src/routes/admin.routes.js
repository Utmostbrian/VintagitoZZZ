import { Router } from 'express';
import { authenticate, requireAdmin, requireCuradorOrAdmin } from '../middlewares/auth.js';
import { uploadImages, uploadDocs, validateImageMagicBytes, validateDocMagicBytes } from '../middlewares/upload.js';
import { assistantRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import {
  createProductSchema,
  updateProductSchema,
  createStyleSchema,
  updateStyleSchema,
  createCollectionSchema,
  updateCollectionSchema,
  createGarmentTypeSchema,
  updateGarmentTypeSchema,
  updateOrderStatusSchema,
  documentMetadataSchema,
  socialLinkSchema,
  socialPostManualSchema,
  updateSiteImageSchema,
  assistantMessageSchema
} from '../validators/index.js';

import { CatalogController } from '../controllers/catalog.controller.js';
import { OrderController } from '../controllers/order.controller.js';
import { DocumentController } from '../controllers/document.controller.js';
import { ReportController } from '../controllers/report.controller.js';
import { SocialController } from '../controllers/social.controller.js';
import { SiteController } from '../controllers/site.controller.js';
import { AdminController } from '../controllers/admin.controller.js';

const router = Router();

// Todas las rutas de administración (/admin/*) requieren autenticación
router.use('/admin', authenticate);

// ==========================================
// 1. SECCIÓN INVENTARIO (ADMIN Y CURADOR)
// ==========================================
// Productos
router.post(
  '/admin/productos',
  requireCuradorOrAdmin,
  uploadImages.array('fotos', 10),
  validateImageMagicBytes,
  validate({ body: createProductSchema }),
  CatalogController.crearProducto
);

router.patch(
  '/admin/productos/:id',
  requireCuradorOrAdmin,
  uploadImages.array('fotos', 10),
  validateImageMagicBytes,
  validate({ body: updateProductSchema }),
  CatalogController.editarProducto
);

router.delete(
  '/admin/productos/:id',
  requireCuradorOrAdmin,
  CatalogController.eliminarProducto
);

router.post(
  '/admin/productos/:id/programar',
  requireCuradorOrAdmin,
  AdminController.programarPrenda
);

// Taxonomías: Estilos
router.post(
  '/admin/estilos',
  requireCuradorOrAdmin,
  validate({ body: createStyleSchema }),
  CatalogController.crearEstilo
);
router.patch(
  '/admin/estilos/:id',
  requireCuradorOrAdmin,
  validate({ body: updateStyleSchema }),
  CatalogController.editarEstilo
);
router.delete(
  '/admin/estilos/:id',
  requireCuradorOrAdmin,
  CatalogController.eliminarEstilo
);

// Taxonomías: Colecciones
router.post(
  '/admin/colecciones',
  requireCuradorOrAdmin,
  validate({ body: createCollectionSchema }),
  CatalogController.crearColeccion
);
router.patch(
  '/admin/colecciones/:id',
  requireCuradorOrAdmin,
  validate({ body: updateCollectionSchema }),
  CatalogController.editarColeccion
);
router.delete(
  '/admin/colecciones/:id',
  requireCuradorOrAdmin,
  CatalogController.eliminarColeccion
);

// Taxonomías: Tipos de prenda
router.post(
  '/admin/tipos',
  requireCuradorOrAdmin,
  validate({ body: createGarmentTypeSchema }),
  CatalogController.crearTipo
);
router.patch(
  '/admin/tipos/:id',
  requireCuradorOrAdmin,
  validate({ body: updateGarmentTypeSchema }),
  CatalogController.editarTipo
);
router.delete(
  '/admin/tipos/:id',
  requireCuradorOrAdmin,
  CatalogController.eliminarTipo
);

// ==========================================
// 2. SECCIÓN DASHBOARD (SOLO ADMIN)
// ==========================================
router.get('/admin/dashboard', requireAdmin, ReportController.obtenerDashboard);

// ==========================================
// 3. SECCIÓN FINANZAS (SOLO ADMIN)
// ==========================================
// Pedidos
router.get('/admin/pedidos', requireAdmin, OrderController.listarPedidos);
router.get('/admin/pedidos/:codigo', requireAdmin, OrderController.obtenerPedido);
router.patch(
  '/admin/pedidos/:codigo',
  requireAdmin,
  validate({ body: updateOrderStatusSchema }),
  OrderController.actualizarPedido
);

// Clientes
router.get('/admin/clientes', requireAdmin, AdminController.listarClientes);
router.get('/admin/clientes/:id', requireAdmin, AdminController.obtenerCliente);

// Documentos privados en Cloudinary
router.post(
  '/admin/documentos',
  requireAdmin,
  uploadDocs.single('archivo'),
  validateDocMagicBytes,
  validate({ body: documentMetadataSchema }),
  DocumentController.subir
);
router.get('/admin/documentos', requireAdmin, DocumentController.listar);
router.get('/admin/documentos/:id', requireAdmin, DocumentController.obtenerUrlDescarga);
router.delete('/admin/documentos/:id', requireAdmin, DocumentController.eliminar);

// Reportes y Exportación CSV
router.get('/admin/reportes/:tipo', requireAdmin, ReportController.obtenerReporte);

// Importación de ventas históricas por CSV
router.post(
  '/admin/importar/ventas',
  requireAdmin,
  uploadDocs.single('archivo'),
  ReportController.importarVentas
);

// ==========================================
// 4. PREDICCIONES DE DEMANDA (SOLO ADMIN)
// ==========================================
router.get('/admin/predicciones', requireAdmin, AdminController.obtenerPredicciones);
router.post('/admin/predicciones/entrenar', requireAdmin, AdminController.entrenarPredicciones);

// ==========================================
// 5. CHAT ASISTENTE IA (SOLO ADMIN)
// ==========================================
router.post(
  '/admin/asistente',
  requireAdmin,
  assistantRateLimiter,
  validate({ body: assistantMessageSchema }),
  AdminController.consultarAsistente
);

// ==========================================
// 6. REDES SOCIALES (SOLO ADMIN)
// ==========================================
router.get('/admin/redes/perfiles', requireAdmin, SocialController.listarPerfiles);
router.post(
  '/admin/redes/perfiles',
  requireAdmin,
  validate({ body: socialLinkSchema }),
  SocialController.crearPerfil
);
router.patch(
  '/admin/redes/perfiles/:id',
  requireAdmin,
  validate({ body: socialLinkSchema.partial() }),
  SocialController.editarPerfil
);
router.delete('/admin/redes/perfiles/:id', requireAdmin, SocialController.eliminarPerfil);

router.post(
  '/admin/social/publicaciones',
  requireAdmin,
  validate({ body: socialPostManualSchema }),
  SocialController.crearPublicacionManual
);
router.patch(
  '/admin/social/publicaciones/:id/vincular',
  requireAdmin,
  SocialController.vincularPrendas
);
router.delete(
  '/admin/social/publicaciones/:id',
  requireAdmin,
  SocialController.eliminarPublicacion
);

// ==========================================
// 7. EDITAR PÁGINA (SOLO ADMIN)
// ==========================================
router.put(
  '/admin/sitio/imagenes/:bloque',
  requireAdmin,
  uploadImages.single('imagen'),
  validateImageMagicBytes,
  validate({ body: updateSiteImageSchema }),
  SiteController.cambiarImagenBloque
);

export default router;

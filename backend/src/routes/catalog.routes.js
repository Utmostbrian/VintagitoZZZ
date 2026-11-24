import { Router } from 'express';
import { CatalogController } from '../controllers/catalog.controller.js';
import { validate } from '../middlewares/validate.js';
import { queryCatalogSchema, checkAvailabilitySchema } from '../validators/index.js';

const router = Router();

router.get('/estilos', CatalogController.listarEstilos);
router.get('/tipos', CatalogController.listarTipos);
router.get('/productos', validate({ query: queryCatalogSchema }), CatalogController.listarProductos);
router.get('/productos/destacados', CatalogController.listarDestacados);
router.get('/productos/:id', CatalogController.obtenerProducto);
router.post('/productos/disponibilidad', validate({ body: checkAvailabilitySchema }), CatalogController.verificarDisponibilidad);

export default router;

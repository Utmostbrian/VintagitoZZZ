import { Router } from 'express';
import { SiteController } from '../controllers/site.controller.js';
import { SocialController } from '../controllers/social.controller.js';

const router = Router();

router.get('/sitio', SiteController.obtenerSitio);
router.get('/social/publicaciones', SocialController.listarPublicacionesPublico);

export default router;

import { Router } from 'express';
import * as seoController from '../controllers/seoController.js';

const router = Router();

router.get('/sitemap.xml', seoController.sitemap);
router.get('/api/seo/render/landing', seoController.landing);
router.get('/api/seo/render/catalogo/:styleSlug{/:collectionSlug}', seoController.catalog);
router.get('/api/seo/render/prenda/:id', seoController.product);

export default router;

import { Router } from 'express';
import * as seoController from '../controllers/seoController.js';
import { INDEXNOW_KEY_PATH } from '../services/IndexNowService.js';

const router = Router();

router.get('/sitemap.xml', seoController.sitemap);
router.get(INDEXNOW_KEY_PATH, seoController.indexNowKey);
router.get('/api/seo/merchant-feed.xml', seoController.merchantFeed);
router.get('/api/seo/render/landing', seoController.landing);
router.get('/api/seo/render/catalogo/:styleSlug{/:collectionSlug}', seoController.catalog);
router.get('/api/seo/render/prenda/:id', seoController.product);

export default router;

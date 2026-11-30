import { Router } from 'express';
import authRoutes from './authRoutes.js';
import publicRoutes from './publicRoutes.js';
import adminRoutes from './adminRoutes.js';
import seoRoutes from './seoRoutes.js';
import { check as healthCheck } from '../controllers/healthController.js';

const router = Router();

router.get('/health', healthCheck);

router.use('/api/auth', authRoutes);

router.use('/api/admin', adminRoutes);

router.use(seoRoutes);

router.use('/api', publicRoutes);

export default router;

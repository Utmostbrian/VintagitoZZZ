import { Router } from 'express';
import authRoutes from './authRoutes.js';
import publicRoutes from './publicRoutes.js';
import adminRoutes from './adminRoutes.js';
import { check as healthCheck } from '../controllers/healthController.js';

const router = Router();

// Ruta de health check
router.get('/health', healthCheck);

// Rutas de autenticacion
router.use('/api/auth', authRoutes);

// Rutas administrativas
router.use('/api/admin', adminRoutes);

// Rutas publicas de la tienda
router.use('/api', publicRoutes);

export default router;

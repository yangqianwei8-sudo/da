import { Router } from 'express';
import archiveRoutes from './archiveRoutes.js';
import projectRoutes from './projectRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import borrowRoutes from './borrowRoutes.js';
import authRoutes from './authRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import auditLogRoutes from './auditLogRoutes.js';
import storageRoutes from './storageRoutes.js';
import settingsRoutes from './settingsRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/archives', archiveRoutes);
router.use('/projects', projectRoutes);
router.use('/categories', categoryRoutes);
router.use('/storage', storageRoutes);
router.use('/settings', settingsRoutes);
router.use('/borrows', borrowRoutes);
router.use('/audit-logs', auditLogRoutes);

export default router;


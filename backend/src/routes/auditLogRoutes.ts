import { Router } from 'express';
import * as auditLogController from '../controllers/auditLogController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);
router.get('/', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(auditLogController.listAuditLogs));

export default router;

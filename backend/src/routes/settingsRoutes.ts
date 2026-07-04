import { Router } from 'express';
import * as settingsController from '../controllers/settingsController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/public', asyncHandler(settingsController.getPublicSettings));
router.use(authenticate);
router.get('/', authorize(['ADMIN']), asyncHandler(settingsController.getSettings));
router.put('/', authorize(['ADMIN']), asyncHandler(settingsController.updateSettings));

export default router;

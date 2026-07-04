import { Router } from 'express';
import * as storageController from '../controllers/storageController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/tree', asyncHandler(storageController.getStorageTree));
router.get('/cascader-options', asyncHandler(storageController.getCascaderOptions));
router.get('/auto-match', asyncHandler(storageController.autoMatchStorage));
router.get('/layers/:id/capacity', asyncHandler(storageController.getLayerCapacity));

router.post('/rooms', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(storageController.createRoom));
router.put('/rooms/:id', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(storageController.updateRoom));
router.delete('/rooms/:id', authorize(['ADMIN']), asyncHandler(storageController.deleteRoom));

router.post(
  '/rooms/:roomId/cabinets',
  authorize(['ADMIN', 'ARCHIVE_MANAGER']),
  asyncHandler(storageController.createCabinet),
);
router.put('/cabinets/:id', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(storageController.updateCabinet));
router.delete('/cabinets/:id', authorize(['ADMIN']), asyncHandler(storageController.deleteCabinet));

router.post(
  '/cabinets/:cabinetId/layers',
  authorize(['ADMIN', 'ARCHIVE_MANAGER']),
  asyncHandler(storageController.createLayer),
);
router.put('/layers/:id', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(storageController.updateLayer));
router.delete('/layers/:id', authorize(['ADMIN']), asyncHandler(storageController.deleteLayer));

router.post(
  '/layers/:layerId/boxes',
  authorize(['ADMIN', 'ARCHIVE_MANAGER']),
  asyncHandler(storageController.createBox),
);
router.put('/boxes/:id', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(storageController.updateBox));
router.delete('/boxes/:id', authorize(['ADMIN']), asyncHandler(storageController.deleteBox));
router.get('/boxes/:id/archives', asyncHandler(storageController.listBoxArchives));

export default router;

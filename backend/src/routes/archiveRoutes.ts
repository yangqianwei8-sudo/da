import { Router } from 'express';
import * as archiveController from '../controllers/archiveController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { uploadSingleFile } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(archiveController.listArchives));
router.post(
  '/shelving',
  authorize(['ADMIN', 'ARCHIVE_MANAGER']),
  asyncHandler(archiveController.shelveArchives),
);
router.post('/', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(archiveController.createArchive));
router.get('/:id', asyncHandler(archiveController.getArchiveById));
router.put('/:id', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(archiveController.updateArchive));
router.post(
  '/:id/unshelving',
  authorize(['ADMIN', 'ARCHIVE_MANAGER']),
  asyncHandler(archiveController.unshelveArchive),
);
router.delete('/:id', authorize(['ADMIN']), asyncHandler(archiveController.deleteArchive));
router.get('/:id/versions', asyncHandler(archiveController.listArchiveVersions));
router.post(
  '/:id/versions',
  authorize(['ADMIN', 'ARCHIVE_MANAGER']),
  uploadSingleFile,
  asyncHandler(archiveController.uploadArchiveVersion),
);

export default router;


import { Router } from 'express';
import * as borrowController from '../controllers/borrowController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(borrowController.listBorrowRecords));
router.get('/:id', asyncHandler(borrowController.getBorrowRecordById));
router.post('/', asyncHandler(borrowController.createBorrowRequest));
router.post(
  '/:id/approve',
  authorize(['ADMIN', 'ARCHIVE_MANAGER', 'PROJECT_MANAGER']),
  asyncHandler(borrowController.reviewBorrowRequest),
);
router.post('/:id/return', asyncHandler(borrowController.markBorrowAsReturned));
router.post('/:id/cancel', asyncHandler(borrowController.cancelBorrowRequest));

export default router;


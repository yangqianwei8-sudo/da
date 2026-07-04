import { Router } from 'express';
import * as categoryController from '../controllers/categoryController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(categoryController.listCategories));
router.post('/', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(categoryController.createCategory));
router.get('/:id', asyncHandler(categoryController.getCategoryById));
router.put('/:id', authorize(['ADMIN', 'ARCHIVE_MANAGER']), asyncHandler(categoryController.updateCategory));
router.delete('/:id', authorize(['ADMIN']), asyncHandler(categoryController.deleteCategory));

export default router;


import { Router } from 'express';
import * as projectController from '../controllers/projectController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(projectController.listProjects));
router.post('/', authorize(['ADMIN', 'PROJECT_MANAGER']), asyncHandler(projectController.createProject));
router.get('/:id', asyncHandler(projectController.getProjectById));
router.put('/:id', authorize(['ADMIN', 'PROJECT_MANAGER']), asyncHandler(projectController.updateProject));
router.delete('/:id', authorize(['ADMIN']), asyncHandler(projectController.deleteProject));

export default router;


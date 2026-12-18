import { Router } from 'express';
import { body } from 'express-validator';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', listCategories);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Category name is required.'),
    body('type').isIn(['income', 'expense']).withMessage('Category type must be income or expense.'),
  ],
  validateRequest,
  createCategory
);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

export default router;


import { Router } from 'express';
import { body } from 'express-validator';
import { listBudgets, createBudget, updateBudget, deleteBudget } from '../controllers/budgetController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', listBudgets);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Budget name is required.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Budget amount must be greater than zero.'),
  ],
  validateRequest,
  createBudget
);
router.put('/:id', updateBudget);
router.delete('/:id', deleteBudget);

export default router;


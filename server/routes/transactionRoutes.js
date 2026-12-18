import { Router } from 'express';
import { body } from 'express-validator';
import {
  listTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from '../controllers/transactionController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { uploadReceipt } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', listTransactions);

router.post(
  '/',
  uploadReceipt.single('receipt'),
  [
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero.'),
    body('date').isISO8601().withMessage('Valid date is required.'),
  ],
  validateRequest,
  createTransaction
);

router.put(
  '/:id',
  uploadReceipt.single('receipt'),
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty.'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than zero.'),
    body('date').optional().isISO8601().withMessage('Valid date is required.'),
  ],
  validateRequest,
  updateTransaction
);

router.delete('/:id', deleteTransaction);

export default router;


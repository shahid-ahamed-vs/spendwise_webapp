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

const forceExpenseQuery = (req, res, next) => {
  req.query.type = 'expense';
  next();
};
const forceExpenseBody = (req, res, next) => {
  req.body.type = 'expense';
  next();
};

router.get('/', forceExpenseQuery, listTransactions);
router.post(
  '/',
  uploadReceipt.single('receipt'),
  forceExpenseBody,
  [
    body('title').trim().notEmpty().withMessage('Expense title is required.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero.'),
    body('date').isISO8601().withMessage('Valid date is required.'),
  ],
  validateRequest,
  createTransaction
);
router.put('/:id', uploadReceipt.single('receipt'), forceExpenseBody, updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;


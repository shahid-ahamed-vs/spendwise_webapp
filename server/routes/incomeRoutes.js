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

const router = Router();
router.use(protect);

const forceIncomeQuery = (req, res, next) => {
  req.query.type = 'income';
  next();
};
const forceIncomeBody = (req, res, next) => {
  req.body.type = 'income';
  next();
};

router.get('/', forceIncomeQuery, listTransactions);
router.post(
  '/',
  forceIncomeBody,
  [
    body('title').trim().notEmpty().withMessage('Income title is required.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero.'),
    body('date').isISO8601().withMessage('Valid date is required.'),
  ],
  validateRequest,
  createTransaction
);
router.put('/:id', forceIncomeBody, updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;


import { Router } from 'express';
import { body } from 'express-validator';
import {
  listSavingsGoals,
  createSavingsGoal,
  updateSavingsGoal,
  contributeToGoal,
  deleteSavingsGoal,
} from '../controllers/savingsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', listSavingsGoals);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Goal name is required.'),
    body('targetAmount').isFloat({ gt: 0 }).withMessage('Target amount must be greater than zero.'),
    body('targetDate').isISO8601().withMessage('Valid target date is required.'),
  ],
  validateRequest,
  createSavingsGoal
);
router.put('/:id', updateSavingsGoal);
router.post(
  '/:id/contribute',
  [body('amount').isFloat({ gt: 0 }).withMessage('Contribution amount must be greater than zero.')],
  validateRequest,
  contributeToGoal
);
router.delete('/:id', deleteSavingsGoal);

export default router;


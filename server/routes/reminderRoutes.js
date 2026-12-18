import { Router } from 'express';
import { body } from 'express-validator';
import {
  listReminders,
  createReminder,
  updateReminder,
  markReminderPaid,
  deleteReminder,
} from '../controllers/reminderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', listReminders);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Bill name is required.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero.'),
    body('dueDate').isISO8601().withMessage('Valid due date is required.'),
  ],
  validateRequest,
  createReminder
);
router.put('/:id', updateReminder);
router.post('/:id/pay', markReminderPaid);
router.delete('/:id', deleteReminder);

export default router;


import { Router } from 'express';
import { body } from 'express-validator';
import { updateProfile, changePassword } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.put(
  '/profile',
  [
    body('fullName').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Full name must be 2–80 characters.'),
    body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'CAD', 'AUD', 'JPY']),
  ],
  validateRequest,
  updateProfile
);

router.put(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters.'),
    body('confirmPassword').notEmpty().withMessage('Confirm password is required.'),
  ],
  validateRequest,
  changePassword
);

export default router;


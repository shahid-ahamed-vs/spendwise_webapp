import { Router } from 'express';
import { body } from 'express-validator';
import {
  getMyFamilyGroups,
  createFamilyGroup,
  inviteFamilyMember,
  joinFamilyGroup,
  updateFamilyGroup,
} from '../controllers/familyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', getMyFamilyGroups);
router.post(
  '/',
  [body('name').trim().notEmpty().withMessage('Family group name is required.')],
  validateRequest,
  createFamilyGroup
);
router.post(
  '/join',
  [body('inviteCode').trim().notEmpty().withMessage('Invite code is required.')],
  validateRequest,
  joinFamilyGroup
);
router.post(
  '/:id/invite',
  [body('email').isEmail().normalizeEmail().withMessage('Valid member email is required.')],
  validateRequest,
  inviteFamilyMember
);
router.put('/:id', updateFamilyGroup);

export default router;


import { Router } from 'express';
import { body } from 'express-validator';
import {
  listStudyPlans,
  createStudyPlan,
  updateStudyPlan,
  logStudyProgress,
  deleteStudyPlan,
} from '../controllers/studyPlanController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', listStudyPlans);
router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Study plan title is required.'),
    body('subject').trim().notEmpty().withMessage('Subject is required.'),
    body('scheduledDate').isISO8601().withMessage('Valid scheduled date is required.'),
    body('plannedMinutes').isInt({ min: 5, max: 720 }).withMessage('Planned duration must be 5–720 minutes.'),
  ],
  validateRequest,
  createStudyPlan
);
router.put('/:id', updateStudyPlan);
router.patch('/:id/progress', logStudyProgress);
router.delete('/:id', deleteStudyPlan);

export default router;


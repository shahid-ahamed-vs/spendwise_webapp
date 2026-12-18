import { Router } from 'express';
import { body } from 'express-validator';
import {
  listFuelRecords,
  createFuelRecord,
  updateFuelRecord,
  deleteFuelRecord,
} from '../controllers/fuelController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', listFuelRecords);
router.post(
  '/',
  [
    body('vehicleId').notEmpty().withMessage('Vehicle selection is required.'),
    body('quantity').isFloat({ gt: 0 }).withMessage('Fuel quantity must be greater than zero.'),
    body('unitPrice').isFloat({ gt: 0 }).withMessage('Fuel unit price must be greater than zero.'),
    body('odometerReading').isFloat({ min: 0 }).withMessage('Odometer reading must be 0 or higher.'),
    body('date').isISO8601().withMessage('Valid date is required.'),
  ],
  validateRequest,
  createFuelRecord
);
router.put('/:id', updateFuelRecord);
router.delete('/:id', deleteFuelRecord);

export default router;


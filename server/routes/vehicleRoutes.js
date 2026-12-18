import { Router } from 'express';
import { body } from 'express-validator';
import { listVehicles, createVehicle, updateVehicle, deleteVehicle } from '../controllers/vehicleController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();
router.use(protect);

router.get('/', listVehicles);
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Vehicle name is required.'),
    body('vehicleType')
      .isIn(['Bike', 'Scooter', 'Car', 'Auto Rickshaw', 'Van', 'Bus', 'Truck', 'Other'])
      .withMessage('Invalid vehicle type.'),
    body('fuelType').isIn(['Petrol', 'Diesel', 'CNG', 'Electric']).withMessage('Invalid fuel type.'),
  ],
  validateRequest,
  createVehicle
);
router.put('/:id', updateVehicle);
router.delete('/:id', deleteVehicle);

export default router;


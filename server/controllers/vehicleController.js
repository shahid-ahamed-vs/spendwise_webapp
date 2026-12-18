import { Vehicle } from '../models/Vehicle.js';
import { FuelRecord } from '../models/FuelRecord.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';

export async function listVehicles(req, res, next) {
  try {
    const vehicles = await Vehicle.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const stats = await FuelRecord.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: '$vehicleId',
          totalCostMinor: { $sum: '$totalCostMinor' },
          totalQuantity: { $sum: '$quantity' },
          totalDistance: { $sum: '$distanceTravelled' },
          fillCount: { $sum: 1 },
          avgMileage: { $avg: '$mileageCalculated' },
          avgCostPerKmMinor: { $avg: '$costPerKmMinor' },
        },
      },
    ]);

    const statsMap = new Map(stats.map((s) => [String(s._id), s]));
    const enriched = vehicles.map((v) => {
      const s = statsMap.get(String(v._id));
      return {
        ...v.toObject(),
        stats: {
          totalCostMinor: s?.totalCostMinor || 0,
          totalQuantity: Number((s?.totalQuantity || 0).toFixed(2)),
          totalDistance: Number((s?.totalDistance || 0).toFixed(2)),
          fillCount: s?.fillCount || 0,
          avgMileage: s?.avgMileage ? Number(s.avgMileage.toFixed(2)) : null,
          avgCostPerKmMinor: s?.avgCostPerKmMinor ? Math.round(s.avgCostPerKmMinor) : null,
        },
      };
    });

    res.json({
      success: true,
      vehicles: enriched,
    });
  } catch (err) {
    next(err);
  }
}

export async function createVehicle(req, res, next) {
  try {
    const { name, vehicleType, fuelType, registrationNickname = '', expectedMileage = 0, currentOdometer = 0, notes = '' } = req.body;
    const vehicle = await Vehicle.create({
      userId: req.user._id,
      name,
      vehicleType,
      fuelType,
      registrationNickname,
      expectedMileage: Number(expectedMileage) || 0,
      currentOdometer: Number(currentOdometer) || 0,
      notes,
    });

    res.status(201).json({
      success: true,
      message: 'Vehicle registered successfully.',
      vehicle,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findOne({ _id: req.params.id, userId: req.user._id });
    if (!vehicle) throw new ApiError(404, 'Vehicle not found.');

    const { name, vehicleType, fuelType, registrationNickname, expectedMileage, notes } = req.body;
    if (name !== undefined) vehicle.name = name;
    if (vehicleType !== undefined) vehicle.vehicleType = vehicleType;
    if (fuelType !== undefined) vehicle.fuelType = fuelType;
    if (registrationNickname !== undefined) vehicle.registrationNickname = registrationNickname;
    if (expectedMileage !== undefined) vehicle.expectedMileage = Number(expectedMileage) || 0;
    if (notes !== undefined) vehicle.notes = notes;

    await vehicle.save();
    res.json({
      success: true,
      message: 'Vehicle updated successfully.',
      vehicle,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findOne({ _id: req.params.id, userId: req.user._id });
    if (!vehicle) throw new ApiError(404, 'Vehicle not found.');

    const linkedFuelRecords = await FuelRecord.find({ vehicleId: vehicle._id, userId: req.user._id });
    const txIds = linkedFuelRecords.map((f) => f.transactionId).filter(Boolean);
    if (txIds.length > 0) {
      await Transaction.deleteMany({ _id: { $in: txIds }, userId: req.user._id });
    }
    await FuelRecord.deleteMany({ vehicleId: vehicle._id, userId: req.user._id });
    await vehicle.deleteOne();

    res.json({
      success: true,
      message: 'Vehicle and associated fuel records deleted.',
    });
  } catch (err) {
    next(err);
  }
}


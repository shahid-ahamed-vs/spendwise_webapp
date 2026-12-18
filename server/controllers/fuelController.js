import { FuelRecord } from '../models/FuelRecord.js';
import { Vehicle } from '../models/Vehicle.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { toMinorUnits } from '../utils/currency.js';
import { recalculateVehicleFuelMetrics } from '../services/fuelService.js';
import { evaluateBudgetsAndNotify } from '../services/budgetNotificationService.js';

export async function listFuelRecords(req, res, next) {
  try {
    const filter = { userId: req.user._id };
    if (req.query.vehicleId) {
      filter.vehicleId = req.query.vehicleId;
    }

    const records = await FuelRecord.find(filter)
      .populate('vehicleId', 'name vehicleType fuelType registrationNickname expectedMileage')
      .sort({ date: -1, odometerReading: -1 });

    // Build dashboard summary across user's vehicles or filtered vehicle
    const allMatching = await FuelRecord.find(filter);
    const totalFuelCostMinor = allMatching.reduce((s, r) => s + r.totalCostMinor, 0);
    const totalFuelQuantity = Number(allMatching.reduce((s, r) => s + r.quantity, 0).toFixed(2));
    const totalDistance = Number(allMatching.reduce((s, r) => s + r.distanceTravelled, 0).toFixed(2));

    const validMileageRecords = allMatching.filter((r) => typeof r.mileageCalculated === 'number' && r.mileageCalculated > 0);
    const avgMileage =
      validMileageRecords.length > 0
        ? Number((validMileageRecords.reduce((s, r) => s + r.mileageCalculated, 0) / validMileageRecords.length).toFixed(2))
        : null;

    const validCostPerKm = allMatching.filter((r) => typeof r.costPerKmMinor === 'number' && r.costPerKmMinor > 0);
    const avgCostPerKmMinor =
      validCostPerKm.length > 0
        ? Math.round(validCostPerKm.reduce((s, r) => s + r.costPerKmMinor, 0) / validCostPerKm.length)
        : null;

    // Monthly fuel consumption (last 6 months / all available grouped by YYYY-MM)
    const monthlyAgg = await FuelRecord.aggregate([
      { $match: filter },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
          },
          totalCostMinor: { $sum: '$totalCostMinor' },
          totalQuantity: { $sum: '$quantity' },
          totalDistance: { $sum: '$distanceTravelled' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthlyTrend = monthlyAgg.map((m) => ({
      monthKey: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
      totalCostMinor: m.totalCostMinor,
      totalQuantity: Number(m.totalQuantity.toFixed(2)),
      totalDistance: Number(m.totalDistance.toFixed(2)),
    }));

    // Vehicle-wise comparison
    const vehicleComparison = await FuelRecord.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: '$vehicleId',
          totalCostMinor: { $sum: '$totalCostMinor' },
          totalQuantity: { $sum: '$quantity' },
          totalDistance: { $sum: '$distanceTravelled' },
          avgMileage: { $avg: '$mileageCalculated' },
        },
      },
      {
        $lookup: {
          from: 'vehicles',
          localField: '_id',
          foreignField: '_id',
          as: 'vehicle',
        },
      },
      { $unwind: '$vehicle' },
      {
        $project: {
          vehicleId: '$_id',
          vehicleName: '$vehicle.name',
          vehicleType: '$vehicle.vehicleType',
          fuelType: '$vehicle.fuelType',
          totalCostMinor: 1,
          totalQuantity: { $round: ['$totalQuantity', 2] },
          totalDistance: { $round: ['$totalDistance', 2] },
          avgMileage: { $round: [{ $ifNull: ['$avgMileage', 0] }, 2] },
        },
      },
    ]);

    res.json({
      success: true,
      records,
      summary: {
        totalFuelCostMinor,
        totalFuelQuantity,
        totalDistance,
        avgMileage,
        avgCostPerKmMinor,
      },
      monthlyTrend,
      vehicleComparison,
    });
  } catch (err) {
    next(err);
  }
}

export async function createFuelRecord(req, res, next) {
  try {
    const {
      vehicleId,
      fuelType,
      quantity,
      unitPrice,
      odometerReading,
      date,
      isFullTank = true,
      notes = '',
      paymentMethod = 'UPI',
      syncToTransactions = true,
    } = req.body;

    const vehicle = await Vehicle.findOne({ _id: vehicleId, userId: req.user._id });
    if (!vehicle) throw new ApiError(404, 'Vehicle not found.');

    const qty = Number(quantity);
    const unitPriceMinor = toMinorUnits(unitPrice, req.user.currency);
    if (qty <= 0 || unitPriceMinor <= 0) {
      throw new ApiError(400, 'Fuel quantity and unit price must be greater than zero.');
    }

    // Backend-validated calculation: Total Fuel Cost = Fuel Quantity × Fuel Unit Price
    const totalCostMinor = Math.round(qty * unitPriceMinor);
    const odo = Number(odometerReading);
    if (Number.isNaN(odo) || odo < 0) {
      throw new ApiError(400, 'Valid odometer reading is required.');
    }

    const fuelRecord = await FuelRecord.create({
      userId: req.user._id,
      vehicleId: vehicle._id,
      fuelType: fuelType || vehicle.fuelType,
      quantity: qty,
      unitPriceMinor,
      totalCostMinor,
      odometerReading: odo,
      date: new Date(date),
      isFullTank: Boolean(isFullTank),
      notes,
    });

    if (syncToTransactions) {
      const catName = fuelRecord.fuelType === 'Diesel' ? 'Diesel' : 'Petrol';
      const category = await Category.findOne({
        userId: req.user._id,
        type: 'expense',
        name: catName,
      });

      const tx = await Transaction.create({
        userId: req.user._id,
        addedByUserId: req.user._id,
        addedByName: req.user.fullName,
        workspaceMode: 'personal',
        type: 'expense',
        title: `${vehicle.name} Fuel (${qty} ${fuelRecord.fuelType === 'CNG' ? 'kg' : fuelRecord.fuelType === 'Electric' ? 'kWh' : 'L'})`,
        amountMinor: totalCostMinor,
        categoryId: category?._id || null,
        categoryName: category?.name || catName,
        categoryGroup: 'TRANSPORT',
        date: fuelRecord.date,
        paymentMethod,
        notes: notes || `Odometer: ${odo} km`,
        vehicleId: vehicle._id,
        fuelRecordId: fuelRecord._id,
      });

      fuelRecord.transactionId = tx._id;
      await fuelRecord.save();

      await evaluateBudgetsAndNotify({
        userId: req.user._id,
        workspaceMode: 'personal',
        date: fuelRecord.date,
      }).catch(() => {});
    }

    await recalculateVehicleFuelMetrics(vehicle._id, req.user._id);
    const updatedRecord = await FuelRecord.findById(fuelRecord._id).populate(
      'vehicleId',
      'name vehicleType fuelType registrationNickname expectedMileage'
    );

    res.status(201).json({
      success: true,
      message: 'Fuel entry recorded and mileage recalculated.',
      record: updatedRecord,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateFuelRecord(req, res, next) {
  try {
    const record = await FuelRecord.findOne({ _id: req.params.id, userId: req.user._id });
    if (!record) throw new ApiError(404, 'Fuel record not found.');

    const { fuelType, quantity, unitPrice, odometerReading, date, isFullTank, notes } = req.body;
    if (fuelType !== undefined) record.fuelType = fuelType;
    if (quantity !== undefined) record.quantity = Number(quantity);
    if (unitPrice !== undefined) record.unitPriceMinor = toMinorUnits(unitPrice, req.user.currency);
    if (odometerReading !== undefined) record.odometerReading = Number(odometerReading);
    if (date !== undefined) record.date = new Date(date);
    if (isFullTank !== undefined) record.isFullTank = Boolean(isFullTank);
    if (notes !== undefined) record.notes = notes;

    record.totalCostMinor = Math.round(record.quantity * record.unitPriceMinor);
    await record.save();

    if (record.transactionId) {
      await Transaction.findByIdAndUpdate(record.transactionId, {
        amountMinor: record.totalCostMinor,
        date: record.date,
        notes: record.notes || `Odometer: ${record.odometerReading} km`,
      });
    }

    await recalculateVehicleFuelMetrics(record.vehicleId, req.user._id);
    const updated = await FuelRecord.findById(record._id).populate(
      'vehicleId',
      'name vehicleType fuelType registrationNickname expectedMileage'
    );

    res.json({
      success: true,
      message: 'Fuel record updated and mileage recalculated.',
      record: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteFuelRecord(req, res, next) {
  try {
    const record = await FuelRecord.findOne({ _id: req.params.id, userId: req.user._id });
    if (!record) throw new ApiError(404, 'Fuel record not found.');

    const vehicleId = record.vehicleId;
    if (record.transactionId) {
      await Transaction.findByIdAndDelete(record.transactionId);
    }

    await record.deleteOne();
    await recalculateVehicleFuelMetrics(vehicleId, req.user._id);

    res.json({
      success: true,
      message: 'Fuel record deleted and vehicle mileage recalculated.',
    });
  } catch (err) {
    next(err);
  }
}


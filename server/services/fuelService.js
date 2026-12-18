import { FuelRecord } from '../models/FuelRecord.js';
import { Vehicle } from '../models/Vehicle.js';

/**
 * Recalculates distance travelled, full-tank-to-full-tank mileage, and cost per km
 * across all fuel records of a vehicle ordered by odometer reading.
 * Partial tank purchases never produce standalone mileage; instead their fuel & cost
 * accumulate until the next full tank fill closes the cycle.
 */
export async function recalculateVehicleFuelMetrics(vehicleId, userId) {
  const records = await FuelRecord.find({ vehicleId, userId }).sort({
    odometerReading: 1,
    date: 1,
    createdAt: 1,
  });

  if (records.length === 0) {
    await Vehicle.findOneAndUpdate({ _id: vehicleId, userId }, { currentOdometer: 0 });
    return [];
  }

  let lastFullTankIndex = -1;
  let pendingFuel = 0;
  let pendingCostMinor = 0;
  let maxOdometer = 0;

  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    if (rec.odometerReading > maxOdometer) {
      maxOdometer = rec.odometerReading;
    }

    const prevRec = i > 0 ? records[i - 1] : null;
    rec.distanceTravelled = prevRec ? Math.max(0, Number((rec.odometerReading - prevRec.odometerReading).toFixed(2))) : 0;

    if (rec.isFullTank) {
      if (lastFullTankIndex === -1) {
        // First full tank establishes baseline odometer
        rec.mileageCalculated = null;
        rec.cycleDistance = 0;
        rec.cycleFuelConsumed = 0;
        rec.costPerKmMinor = null;
        rec.mileageStatus = 'baseline_full';
        lastFullTankIndex = i;
        pendingFuel = 0;
        pendingCostMinor = 0;
      } else {
        const baselineOdo = records[lastFullTankIndex].odometerReading;
        const cycleDistance = Number((rec.odometerReading - baselineOdo).toFixed(2));
        const cycleFuelConsumed = Number((pendingFuel + rec.quantity).toFixed(3));
        const cycleCostMinor = pendingCostMinor + rec.totalCostMinor;

        if (cycleDistance > 0 && cycleFuelConsumed > 0) {
          rec.mileageCalculated = Number((cycleDistance / cycleFuelConsumed).toFixed(2));
          rec.cycleDistance = cycleDistance;
          rec.cycleFuelConsumed = cycleFuelConsumed;
          rec.costPerKmMinor = Math.round(cycleCostMinor / cycleDistance);
          rec.mileageStatus = 'full_cycle_calculated';
        } else {
          rec.mileageCalculated = null;
          rec.cycleDistance = 0;
          rec.cycleFuelConsumed = 0;
          rec.costPerKmMinor = null;
          rec.mileageStatus = 'insufficient_data';
        }

        lastFullTankIndex = i;
        pendingFuel = 0;
        pendingCostMinor = 0;
      }
    } else {
      // Partial fill: never compute mileage alone
      rec.mileageCalculated = null;
      rec.cycleDistance = 0;
      rec.cycleFuelConsumed = 0;
      rec.costPerKmMinor = null;

      if (lastFullTankIndex >= 0) {
        rec.mileageStatus = 'partial_pending';
        pendingFuel += rec.quantity;
        pendingCostMinor += rec.totalCostMinor;
      } else {
        rec.mileageStatus = 'insufficient_data';
      }
    }

    await rec.save();
  }

  await Vehicle.findOneAndUpdate({ _id: vehicleId, userId }, { currentOdometer: maxOdometer });
  return records;
}


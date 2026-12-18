import mongoose from 'mongoose';

const fuelRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
      index: true,
    },
    fuelType: {
      type: String,
      enum: ['Petrol', 'Diesel', 'CNG', 'Electric'],
      required: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Fuel quantity is required'],
      min: [0.01, 'Fuel quantity must be greater than zero'],
    },
    unitPriceMinor: {
      type: Number,
      required: [true, 'Fuel unit price is required'],
      min: [1, 'Unit price must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'unitPriceMinor must be an integer minor unit',
      },
    },
    totalCostMinor: {
      type: Number,
      required: true,
      min: [1, 'Total cost must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'totalCostMinor must be an integer minor unit',
      },
    },
    odometerReading: {
      type: Number,
      required: [true, 'Odometer reading is required'],
      min: [0, 'Odometer reading cannot be negative'],
    },
    distanceTravelled: {
      type: Number,
      default: 0,
      min: 0,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      index: true,
    },
    isFullTank: {
      type: Boolean,
      default: true,
    },
    mileageCalculated: {
      type: Number,
      default: null,
    },
    cycleDistance: {
      type: Number,
      default: 0,
    },
    cycleFuelConsumed: {
      type: Number,
      default: 0,
    },
    costPerKmMinor: {
      type: Number,
      default: null,
    },
    mileageStatus: {
      type: String,
      enum: ['baseline_full', 'full_cycle_calculated', 'partial_pending', 'insufficient_data'],
      default: 'insufficient_data',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

fuelRecordSchema.index({ userId: 1, vehicleId: 1, odometerReading: 1, date: 1 });
fuelRecordSchema.index({ userId: 1, date: -1 });

export const FuelRecord = mongoose.model('FuelRecord', fuelRecordSchema);


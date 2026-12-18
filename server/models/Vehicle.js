import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Vehicle name is required'],
      trim: true,
      maxlength: 80,
    },
    vehicleType: {
      type: String,
      enum: ['Bike', 'Scooter', 'Car', 'Auto Rickshaw', 'Van', 'Bus', 'Truck', 'Other'],
      required: true,
    },
    fuelType: {
      type: String,
      enum: ['Petrol', 'Diesel', 'CNG', 'Electric'],
      required: true,
    },
    registrationNickname: {
      type: String,
      trim: true,
      maxlength: 40,
      default: '',
    },
    expectedMileage: {
      type: Number,
      min: 0,
      default: 0,
    },
    currentOdometer: {
      type: Number,
      min: 0,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

vehicleSchema.index({ userId: 1, name: 1 });

export const Vehicle = mongoose.model('Vehicle', vehicleSchema);


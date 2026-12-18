import mongoose from 'mongoose';

const savingsGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Goal name is required'],
      trim: true,
      maxlength: 100,
    },
    targetAmountMinor: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [1, 'Target amount must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'targetAmountMinor must be an integer minor unit',
      },
    },
    currentSavingsMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'currentSavingsMinor must be an integer minor unit',
      },
    },
    targetDate: {
      type: Date,
      required: [true, 'Target date is required'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    icon: {
      type: String,
      default: 'Target',
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
    },
  },
  {
    timestamps: true,
  }
);

savingsGoalSchema.index({ userId: 1, status: 1 });

export const SavingsGoal = mongoose.model('SavingsGoal', savingsGoalSchema);


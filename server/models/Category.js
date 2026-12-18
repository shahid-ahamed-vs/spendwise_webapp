import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [60, 'Category name cannot exceed 60 characters'],
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
    },
    group: {
      type: String,
      enum: ['HOME', 'FOOD', 'TRANSPORT', 'PERSONAL', 'FINANCIAL', 'FAMILY', 'OTHER', 'INCOME', 'BUSINESS', 'CUSTOM'],
      default: 'CUSTOM',
    },
    icon: {
      type: String,
      default: 'Tag',
      trim: true,
    },
    color: {
      type: String,
      default: '#10B981',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    monthlyBudgetMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'monthlyBudgetMinor must be an integer minor unit',
      },
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

categorySchema.index({ userId: 1, type: 1, name: 1 }, { unique: true });

export const Category = mongoose.model('Category', categorySchema);


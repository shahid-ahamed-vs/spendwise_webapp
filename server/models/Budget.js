import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    familyGroupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FamilyGroup',
      default: null,
      index: true,
    },
    workspaceMode: {
      type: String,
      enum: ['personal', 'family', 'business'],
      default: 'personal',
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Budget name is required'],
      trim: true,
      maxlength: 80,
    },
    budgetType: {
      type: String,
      enum: ['overall', 'category', 'custom'],
      default: 'category',
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    categoryName: {
      type: String,
      trim: true,
      default: '',
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2000,
      max: 2100,
    },
    amountMinor: {
      type: Number,
      required: [true, 'Budget amount is required'],
      min: [1, 'Budget amount must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'amountMinor must be an integer minor unit',
      },
    },
    alertThresholdsSent: {
      type: [Number],
      default: [],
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

budgetSchema.index({ userId: 1, workspaceMode: 1, year: 1, month: 1 });
budgetSchema.index({ familyGroupId: 1, year: 1, month: 1 });

export const Budget = mongoose.model('Budget', budgetSchema);


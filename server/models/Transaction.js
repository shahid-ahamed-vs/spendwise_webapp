import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    addedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    addedByName: {
      type: String,
      trim: true,
      default: '',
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
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: [true, 'Transaction type is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    amountMinor: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [1, 'Amount must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'amountMinor must be an integer minor unit',
      },
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    categoryName: {
      type: String,
      trim: true,
      default: 'Miscellaneous',
    },
    categoryGroup: {
      type: String,
      trim: true,
      default: 'OTHER',
    },
    incomeSource: {
      type: String,
      enum: [
        'Salary',
        'Business Income',
        'Freelancing',
        'Part-time Income',
        'Rental Income',
        'Investment Income',
        'Other Income',
        '',
      ],
      default: '',
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'UPI', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Other'],
      default: 'UPI',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    receiptUrl: {
      type: String,
      default: '',
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    fuelRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FuelRecord',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ userId: 1, workspaceMode: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ familyGroupId: 1, date: -1 });
transactionSchema.index({ title: 'text', categoryName: 'text', notes: 'text' });

export const Transaction = mongoose.model('Transaction', transactionSchema);


import mongoose from 'mongoose';

const billReminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Bill name is required'],
      trim: true,
      maxlength: 100,
    },
    amountMinor: {
      type: Number,
      required: [true, 'Bill amount is required'],
      min: [1, 'Amount must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'amountMinor must be an integer minor unit',
      },
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      index: true,
    },
    recurrence: {
      type: String,
      enum: ['one-time', 'weekly', 'monthly', 'quarterly', 'yearly'],
      default: 'monthly',
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    categoryName: {
      type: String,
      trim: true,
      default: 'Utilities',
    },
    status: {
      type: String,
      enum: ['upcoming', 'paid', 'overdue'],
      default: 'upcoming',
    },
    paidAt: {
      type: Date,
      default: null,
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

billReminderSchema.index({ userId: 1, status: 1, dueDate: 1 });

export const BillReminder = mongoose.model('BillReminder', billReminderSchema);


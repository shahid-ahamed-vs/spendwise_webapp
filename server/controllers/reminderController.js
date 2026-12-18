import { BillReminder } from '../models/BillReminder.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { toMinorUnits } from '../utils/currency.js';
import { advanceDueDate, syncBillStatusesAndNotify } from '../services/billReminderService.js';

export async function listReminders(req, res, next) {
  try {
    await syncBillStatusesAndNotify(req.user._id);
    const filter = { userId: req.user._id };
    if (req.query.status && ['upcoming', 'paid', 'overdue'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const reminders = await BillReminder.find(filter).sort({ status: 1, dueDate: 1 });
    res.json({
      success: true,
      reminders,
    });
  } catch (err) {
    next(err);
  }
}

export async function createReminder(req, res, next) {
  try {
    const { name, amount, dueDate, recurrence = 'monthly', categoryId = null, categoryName = 'Utilities', notes = '' } = req.body;
    const amountMinor = toMinorUnits(amount, req.user.currency);
    if (amountMinor <= 0) throw new ApiError(400, 'Amount must be greater than zero.');

    let resolvedCategoryName = categoryName;
    if (categoryId) {
      const cat = await Category.findOne({ _id: categoryId, userId: req.user._id });
      if (cat) resolvedCategoryName = cat.name;
    }

    const parsedDue = new Date(dueDate);
    const now = new Date();
    const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const status = parsedDue < startOfToday ? 'overdue' : 'upcoming';

    const reminder = await BillReminder.create({
      userId: req.user._id,
      name,
      amountMinor,
      dueDate: parsedDue,
      recurrence,
      categoryId: categoryId || null,
      categoryName: resolvedCategoryName,
      status,
      notes,
    });

    res.status(201).json({
      success: true,
      message: 'Bill reminder created.',
      reminder,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateReminder(req, res, next) {
  try {
    const reminder = await BillReminder.findOne({ _id: req.params.id, userId: req.user._id });
    if (!reminder) throw new ApiError(404, 'Bill reminder not found.');

    const { name, amount, dueDate, recurrence, categoryId, categoryName, status, notes } = req.body;
    if (name !== undefined) reminder.name = name;
    if (amount !== undefined) {
      const m = toMinorUnits(amount, req.user.currency);
      if (m <= 0) throw new ApiError(400, 'Amount must be greater than zero.');
      reminder.amountMinor = m;
    }
    if (dueDate !== undefined) reminder.dueDate = new Date(dueDate);
    if (recurrence !== undefined) reminder.recurrence = recurrence;
    if (categoryId !== undefined) {
      reminder.categoryId = categoryId || null;
      if (categoryId) {
        const cat = await Category.findOne({ _id: categoryId, userId: req.user._id });
        if (cat) reminder.categoryName = cat.name;
      }
    }
    if (categoryName !== undefined) reminder.categoryName = categoryName;
    if (status !== undefined && ['upcoming', 'paid', 'overdue'].includes(status)) {
      reminder.status = status;
      if (status === 'paid') reminder.paidAt = new Date();
    }
    if (notes !== undefined) reminder.notes = notes;

    await reminder.save();
    res.json({
      success: true,
      message: 'Bill reminder updated.',
      reminder,
    });
  } catch (err) {
    next(err);
  }
}

export async function markReminderPaid(req, res, next) {
  try {
    const reminder = await BillReminder.findOne({ _id: req.params.id, userId: req.user._id });
    if (!reminder) throw new ApiError(404, 'Bill reminder not found.');

    const { recordTransaction = true, paymentMethod = 'UPI' } = req.body || {};

    reminder.status = 'paid';
    reminder.paidAt = new Date();
    await reminder.save();

    if (recordTransaction) {
      await Transaction.create({
        userId: req.user._id,
        addedByUserId: req.user._id,
        addedByName: req.user.fullName,
        workspaceMode: 'personal',
        type: 'expense',
        title: `Bill Paid: ${reminder.name}`,
        amountMinor: reminder.amountMinor,
        categoryId: reminder.categoryId || null,
        categoryName: reminder.categoryName || 'Miscellaneous',
        categoryGroup: 'HOME',
        date: new Date(),
        paymentMethod,
        notes: reminder.notes || 'Paid from bill reminders',
      });
    }

    let nextReminder = null;
    if (reminder.recurrence !== 'one-time') {
      const nextDue = advanceDueDate(reminder.dueDate, reminder.recurrence);
      if (nextDue) {
        nextReminder = await BillReminder.create({
          userId: req.user._id,
          name: reminder.name,
          amountMinor: reminder.amountMinor,
          dueDate: nextDue,
          recurrence: reminder.recurrence,
          categoryId: reminder.categoryId,
          categoryName: reminder.categoryName,
          status: 'upcoming',
          notes: reminder.notes,
        });
      }
    }

    res.json({
      success: true,
      message: nextReminder
        ? 'Bill marked as paid and next recurring reminder scheduled.'
        : 'Bill marked as paid.',
      reminder,
      nextReminder,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteReminder(req, res, next) {
  try {
    const reminder = await BillReminder.findOne({ _id: req.params.id, userId: req.user._id });
    if (!reminder) throw new ApiError(404, 'Bill reminder not found.');

    await reminder.deleteOne();
    res.json({
      success: true,
      message: 'Bill reminder deleted.',
    });
  } catch (err) {
    next(err);
  }
}


import { Transaction } from '../models/Transaction.js';
import { Category } from '../models/Category.js';
import { ApiError } from '../utils/ApiError.js';
import { toMinorUnits } from '../utils/currency.js';
import { resolveDateRange } from '../utils/dateRange.js';
import { resolveWorkspaceContext } from '../services/workspaceService.js';
import { evaluateBudgetsAndNotify } from '../services/budgetNotificationService.js';

export async function listTransactions(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user);
    const {
      search,
      type,
      categoryId,
      paymentMethod,
      period,
      startDate,
      endDate,
      tzOffsetMinutes,
      sortBy = 'date',
      sortOrder = 'desc',
      page = 1,
      limit = 15,
    } = req.query;

    const filter = { ...ctx.queryFilter };

    if (type && ['income', 'expense'].includes(type)) {
      filter.type = type;
    }

    if (categoryId) {
      filter.categoryId = categoryId;
    }

    if (paymentMethod) {
      filter.paymentMethod = paymentMethod;
    }

    if (period || (startDate && endDate)) {
      const range = resolveDateRange({
        period: period || 'custom',
        startDate,
        endDate,
        tzOffsetMinutes,
      });
      filter.date = { $gte: range.start, $lte: range.end };
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { categoryName: regex }, { notes: regex }, { incomeSource: regex }];
    }

    const allowedSortFields = {
      date: 'date',
      amount: 'amountMinor',
      createdAt: 'createdAt',
      title: 'title',
    };
    const sortField = allowedSortFields[sortBy] || 'date';
    const order = sortOrder === 'asc' ? 1 : -1;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [items, totalCount, totalsAgg] = await Promise.all([
      Transaction.find(filter)
        .sort({ [sortField]: order, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Transaction.countDocuments(filter),
      Transaction.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$type',
            totalMinor: { $sum: '$amountMinor' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = { incomeMinor: 0, expenseMinor: 0 };
    for (const row of totalsAgg) {
      if (row._id === 'income') summary.incomeMinor = row.totalMinor;
      if (row._id === 'expense') summary.expenseMinor = row.totalMinor;
    }

    res.json({
      success: true,
      transactions: items,
      summary,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createTransaction(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user, { requireWrite: true });
    const {
      type,
      title,
      amount,
      categoryId,
      categoryName,
      incomeSource = '',
      date,
      paymentMethod = 'UPI',
      notes = '',
      description = '',
    } = req.body;

    const amountMinor = toMinorUnits(amount, req.user.currency);
    if (amountMinor <= 0) {
      throw new ApiError(400, 'Amount must be greater than zero.');
    }

    let resolvedCategory = null;
    if (categoryId) {
      resolvedCategory = await Category.findOne({ _id: categoryId, userId: req.user._id });
      if (!resolvedCategory) {
        // Fallback if family member created tx using their own category ID or name
        resolvedCategory = await Category.findById(categoryId);
      }
    } else if (type === 'income' && incomeSource) {
      resolvedCategory = await Category.findOne({
        userId: req.user._id,
        type: 'income',
        name: incomeSource,
      });
    }

    const finalCategoryName =
      resolvedCategory?.name || categoryName || (type === 'income' ? incomeSource || 'Other Income' : 'Miscellaneous');
    const finalCategoryGroup =
      resolvedCategory?.group || (type === 'income' ? 'INCOME' : 'OTHER');

    const receiptUrl = req.file ? `/uploads/${req.file.filename}` : '';

    const transaction = await Transaction.create({
      ...ctx.ownerPayload,
      type,
      title,
      amountMinor,
      categoryId: resolvedCategory?._id || null,
      categoryName: finalCategoryName,
      categoryGroup: finalCategoryGroup,
      incomeSource: type === 'income' ? incomeSource || finalCategoryName : '',
      date: new Date(date),
      paymentMethod,
      notes: notes || description || '',
      receiptUrl,
    });

    if (type === 'expense') {
      await evaluateBudgetsAndNotify({
        userId: ctx.ownerPayload.userId,
        familyGroupId: ctx.ownerPayload.familyGroupId,
        workspaceMode: ctx.workspaceMode,
        date: transaction.date,
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: `${type === 'income' ? 'Income' : 'Expense'} recorded successfully.`,
      transaction,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTransaction(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user, { requireWrite: true });
    const transaction = await Transaction.findOne({ _id: req.params.id, ...ctx.queryFilter });
    if (!transaction) {
      throw new ApiError(404, 'Transaction not found.');
    }

    const { title, amount, type, categoryId, incomeSource, date, paymentMethod, notes, description } = req.body;

    if (title !== undefined) transaction.title = title;
    if (type !== undefined && ['income', 'expense'].includes(type)) transaction.type = type;
    if (amount !== undefined) {
      const amountMinor = toMinorUnits(amount, req.user.currency);
      if (amountMinor <= 0) throw new ApiError(400, 'Amount must be greater than zero.');
      transaction.amountMinor = amountMinor;
    }
    if (categoryId !== undefined) {
      if (categoryId) {
        const cat = await Category.findById(categoryId);
        if (cat) {
          transaction.categoryId = cat._id;
          transaction.categoryName = cat.name;
          transaction.categoryGroup = cat.group;
        }
      } else {
        transaction.categoryId = null;
      }
    }
    if (incomeSource !== undefined) {
      transaction.incomeSource = incomeSource;
      if (transaction.type === 'income' && !categoryId && incomeSource) {
        transaction.categoryName = incomeSource;
      }
    }
    if (date !== undefined) transaction.date = new Date(date);
    if (paymentMethod !== undefined) transaction.paymentMethod = paymentMethod;
    if (notes !== undefined || description !== undefined) {
      transaction.notes = notes ?? description ?? '';
    }
    if (req.file) {
      transaction.receiptUrl = `/uploads/${req.file.filename}`;
    }

    await transaction.save();

    if (transaction.type === 'expense') {
      await evaluateBudgetsAndNotify({
        userId: ctx.ownerPayload.userId,
        familyGroupId: ctx.ownerPayload.familyGroupId,
        workspaceMode: ctx.workspaceMode,
        date: transaction.date,
      }).catch(() => {});
    }

    res.json({
      success: true,
      message: 'Transaction updated successfully.',
      transaction,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteTransaction(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user, { requireWrite: true });
    const transaction = await Transaction.findOne({ _id: req.params.id, ...ctx.queryFilter });
    if (!transaction) {
      throw new ApiError(404, 'Transaction not found.');
    }

    await transaction.deleteOne();

    res.json({
      success: true,
      message: 'Transaction deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}


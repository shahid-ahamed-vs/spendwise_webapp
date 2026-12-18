import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { ApiError } from '../utils/ApiError.js';
import { toMinorUnits } from '../utils/currency.js';
import { resolveWorkspaceContext } from '../services/workspaceService.js';
import { attachSpentToBudgets, evaluateBudgetsAndNotify } from '../services/budgetNotificationService.js';

export async function listBudgets(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user);
    const now = new Date();
    const month = Number(req.query.month) || now.getUTCMonth() + 1;
    const year = Number(req.query.year) || now.getUTCFullYear();

    const budgets = await Budget.find({
      ...ctx.queryFilter,
      month,
      year,
    }).sort({ budgetType: 1, createdAt: -1 });

    const enriched = await attachSpentToBudgets(budgets, ctx.queryFilter);

    res.json({
      success: true,
      month,
      year,
      budgets: enriched,
    });
  } catch (err) {
    next(err);
  }
}

export async function createBudget(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user, { requireWrite: true });
    const { name, budgetType = 'category', categoryId = null, month, year, amount, notes = '' } = req.body;

    const now = new Date();
    const targetMonth = Number(month) || now.getUTCMonth() + 1;
    const targetYear = Number(year) || now.getUTCFullYear();
    const amountMinor = toMinorUnits(amount, req.user.currency);
    if (amountMinor <= 0) throw new ApiError(400, 'Budget amount must be greater than zero.');

    let categoryName = '';
    let resolvedCategoryId = null;
    if (budgetType !== 'overall' && categoryId) {
      const cat = await Category.findById(categoryId);
      if (!cat) throw new ApiError(404, 'Selected category not found.');
      resolvedCategoryId = cat._id;
      categoryName = cat.name;
    }

    const budget = await Budget.create({
      userId: ctx.ownerPayload.userId,
      familyGroupId: ctx.ownerPayload.familyGroupId,
      workspaceMode: ctx.workspaceMode,
      name,
      budgetType,
      categoryId: resolvedCategoryId,
      categoryName,
      month: targetMonth,
      year: targetYear,
      amountMinor,
      notes,
    });

    await evaluateBudgetsAndNotify({
      userId: ctx.ownerPayload.userId,
      familyGroupId: ctx.ownerPayload.familyGroupId,
      workspaceMode: ctx.workspaceMode,
      date: new Date(Date.UTC(targetYear, targetMonth - 1, 15)),
    }).catch(() => {});

    const [enriched] = await attachSpentToBudgets([budget], ctx.queryFilter);

    res.status(201).json({
      success: true,
      message: 'Budget created successfully.',
      budget: enriched,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateBudget(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user, { requireWrite: true });
    const budget = await Budget.findOne({ _id: req.params.id, ...ctx.queryFilter });
    if (!budget) throw new ApiError(404, 'Budget not found.');

    const { name, amount, budgetType, categoryId, month, year, notes } = req.body;
    if (name !== undefined) budget.name = name;
    if (budgetType !== undefined) budget.budgetType = budgetType;
    if (month !== undefined) budget.month = Number(month);
    if (year !== undefined) budget.year = Number(year);
    if (notes !== undefined) budget.notes = notes;
    if (amount !== undefined) {
      const amountMinor = toMinorUnits(amount, req.user.currency);
      if (amountMinor <= 0) throw new ApiError(400, 'Budget amount must be greater than zero.');
      budget.amountMinor = amountMinor;
      budget.alertThresholdsSent = [];
    }
    if (categoryId !== undefined) {
      if (categoryId && budget.budgetType !== 'overall') {
        const cat = await Category.findById(categoryId);
        if (!cat) throw new ApiError(404, 'Category not found.');
        budget.categoryId = cat._id;
        budget.categoryName = cat.name;
      } else {
        budget.categoryId = null;
        budget.categoryName = '';
      }
    }

    await budget.save();

    await evaluateBudgetsAndNotify({
      userId: ctx.ownerPayload.userId,
      familyGroupId: ctx.ownerPayload.familyGroupId,
      workspaceMode: ctx.workspaceMode,
      date: new Date(Date.UTC(budget.year, budget.month - 1, 15)),
    }).catch(() => {});

    const [enriched] = await attachSpentToBudgets([budget], ctx.queryFilter);

    res.json({
      success: true,
      message: 'Budget updated successfully.',
      budget: enriched,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteBudget(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user, { requireWrite: true });
    const budget = await Budget.findOne({ _id: req.params.id, ...ctx.queryFilter });
    if (!budget) throw new ApiError(404, 'Budget not found.');

    await budget.deleteOne();
    res.json({
      success: true,
      message: 'Budget deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}


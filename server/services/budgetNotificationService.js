import { Budget } from '../models/Budget.js';
import { Transaction } from '../models/Transaction.js';
import { Notification } from '../models/Notification.js';
import { getMonthWindow } from '../utils/dateRange.js';

export async function evaluateBudgetsAndNotify({ userId, familyGroupId = null, workspaceMode = 'personal', date = new Date() }) {
  const d = new Date(date);
  const month = d.getUTCMonth() + 1;
  const year = d.getUTCFullYear();
  const { start, end } = getMonthWindow(year, month);

  const scopeFilter =
    workspaceMode === 'family' && familyGroupId
      ? { familyGroupId, workspaceMode: 'family' }
      : { userId, workspaceMode };

  const budgets = await Budget.find({
    ...scopeFilter,
    month,
    year,
  });

  if (!budgets.length) return;

  const expenses = await Transaction.aggregate([
    {
      $match: {
        ...scopeFilter,
        type: 'expense',
        date: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: '$categoryId',
        totalMinor: { $sum: '$amountMinor' },
      },
    },
  ]);

  const totalSpentMinor = expenses.reduce((sum, item) => sum + item.totalMinor, 0);
  const byCategoryMap = new Map(
    expenses.map((item) => [item._id ? String(item._id) : 'uncategorized', item.totalMinor])
  );

  for (const budget of budgets) {
    let spentMinor = 0;
    if (budget.budgetType === 'overall' || !budget.categoryId) {
      spentMinor = totalSpentMinor;
    } else {
      spentMinor = byCategoryMap.get(String(budget.categoryId)) || 0;
    }

    const percentUsed = budget.amountMinor > 0 ? Math.round((spentMinor / budget.amountMinor) * 100) : 0;
    const thresholds = [
      { level: 100, type: 'budget_100', title: `Budget Exceeded: ${budget.name}`, msg: `You have reached ${percentUsed}% of your ${budget.name} budget.` },
      { level: 80, type: 'budget_80', title: `80% Budget Alert: ${budget.name}`, msg: `You have used ${percentUsed}% of your ${budget.name} budget.` },
      { level: 50, type: 'budget_50', title: `50% Budget Reached: ${budget.name}`, msg: `You have used ${percentUsed}% of your ${budget.name} budget.` },
    ];

    const sent = new Set(budget.alertThresholdsSent || []);
    let updated = false;

    for (const t of thresholds) {
      if (percentUsed >= t.level && !sent.has(t.level)) {
        const dedupeKey = `budget:${budget._id}:${t.level}`;
        const existing = await Notification.findOne({ userId: budget.userId, dedupeKey });
        if (!existing) {
          await Notification.create({
            userId: budget.userId,
            type: t.type,
            title: t.title,
            message: t.msg,
            relatedEntityType: 'Budget',
            relatedEntityId: budget._id,
            dedupeKey,
          });
        }
        sent.add(t.level);
        updated = true;
      }
    }

    if (updated) {
      budget.alertThresholdsSent = Array.from(sent);
      await budget.save();
    }
  }
}

export async function attachSpentToBudgets(budgets, scopeFilter) {
  if (!budgets.length) return [];

  // Group by month/year pairs present
  const monthKeys = new Map();
  for (const b of budgets) {
    const key = `${b.year}-${b.month}`;
    if (!monthKeys.has(key)) {
      monthKeys.set(key, { year: b.year, month: b.month, ...getMonthWindow(b.year, b.month) });
    }
  }

  const spendingCache = new Map();
  for (const [key, win] of monthKeys.entries()) {
    const agg = await Transaction.aggregate([
      {
        $match: {
          ...scopeFilter,
          type: 'expense',
          date: { $gte: win.start, $lte: win.end },
        },
      },
      {
        $group: {
          _id: '$categoryId',
          totalMinor: { $sum: '$amountMinor' },
        },
      },
    ]);
    const totalMinor = agg.reduce((s, r) => s + r.totalMinor, 0);
    const byCat = new Map(agg.map((r) => [r._id ? String(r._id) : 'none', r.totalMinor]));
    spendingCache.set(key, { totalMinor, byCat });
  }

  return budgets.map((b) => {
    const obj = b.toObject ? b.toObject() : { ...b };
    const cache = spendingCache.get(`${b.year}-${b.month}`);
    let spentMinor = 0;
    if (cache) {
      if (b.budgetType === 'overall' || !b.categoryId) {
        spentMinor = cache.totalMinor;
      } else {
        spentMinor = cache.byCat.get(String(b.categoryId)) || 0;
      }
    }
    const remainingMinor = b.amountMinor - spentMinor;
    const percentageUsed = b.amountMinor > 0 ? Number(((spentMinor / b.amountMinor) * 100).toFixed(1)) : 0;
    return {
      ...obj,
      spentMinor,
      remainingMinor,
      percentageUsed,
      isExceeded: spentMinor > b.amountMinor,
    };
  });
}


import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { FuelRecord } from '../models/FuelRecord.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { resolveDateRange } from '../utils/dateRange.js';
import { resolveWorkspaceContext } from '../services/workspaceService.js';
import { attachSpentToBudgets } from '../services/budgetNotificationService.js';

export async function getAnalytics(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user);
    const {
      period = 'this_year',
      startDate,
      endDate,
      categoryId,
      paymentMethod,
      vehicleId,
      tzOffsetMinutes = 0,
    } = req.query;

    const { start, end } = resolveDateRange({ period, startDate, endDate, tzOffsetMinutes });

    const txFilter = {
      ...ctx.queryFilter,
      date: { $gte: start, $lte: end },
    };

    if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
      txFilter.categoryId = new mongoose.Types.ObjectId(categoryId);
    }
    if (paymentMethod) {
      txFilter.paymentMethod = paymentMethod;
    }

    const fuelFilter = {
      userId: req.user._id,
      date: { $gte: start, $lte: end },
    };
    if (vehicleId && mongoose.Types.ObjectId.isValid(vehicleId)) {
      fuelFilter.vehicleId = new mongoose.Types.ObjectId(vehicleId);
    }

    const now = new Date();
    const currentMonth = now.getUTCMonth() + 1;
    const currentYear = now.getUTCFullYear();

    const [
      monthlyAgg,
      categoryAgg,
      dailyAgg,
      weeklyAgg,
      yearlyAgg,
      fuelMonthlyAgg,
      budgets,
      savingsGoals,
    ] = await Promise.all([
      Transaction.aggregate([
        { $match: txFilter },
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' }, type: '$type' },
            totalMinor: { $sum: '$amountMinor' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Transaction.aggregate([
        { $match: { ...txFilter, type: 'expense' } },
        {
          $group: {
            _id: '$categoryName',
            totalMinor: { $sum: '$amountMinor' },
            count: { $sum: 1 },
          },
        },
        { $sort: { totalMinor: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { ...txFilter, type: 'expense' } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            expenseMinor: { $sum: '$amountMinor' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Transaction.aggregate([
        { $match: { ...txFilter, type: 'expense' } },
        {
          $group: {
            _id: { year: { $isoWeekYear: '$date' }, week: { $isoWeek: '$date' } },
            expenseMinor: { $sum: '$amountMinor' },
          },
        },
        { $sort: { '_id.year': 1, '_id.week': 1 } },
      ]),
      Transaction.aggregate([
        { $match: { ...ctx.queryFilter } },
        {
          $group: {
            _id: { year: { $year: '$date' }, type: '$type' },
            totalMinor: { $sum: '$amountMinor' },
          },
        },
        { $sort: { '_id.year': 1 } },
      ]),
      FuelRecord.aggregate([
        { $match: fuelFilter },
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' } },
            totalCostMinor: { $sum: '$totalCostMinor' },
            totalQuantity: { $sum: '$quantity' },
            totalDistance: { $sum: '$distanceTravelled' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Budget.find({ ...ctx.queryFilter, month: currentMonth, year: currentYear }),
      SavingsGoal.find({ userId: req.user._id }).sort({ createdAt: 1 }),
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyMap = new Map();
    for (const row of monthlyAgg) {
      const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, {
          key,
          label: `${monthNames[row._id.month - 1]} ${String(row._id.year).slice(-2)}`,
          incomeMinor: 0,
          expenseMinor: 0,
        });
      }
      const entry = monthlyMap.get(key);
      if (row._id.type === 'income') entry.incomeMinor = row.totalMinor;
      if (row._id.type === 'expense') entry.expenseMinor = row.totalMinor;
    }

    const yearlyMap = new Map();
    for (const row of yearlyAgg) {
      const yr = String(row._id.year);
      if (!yearlyMap.has(yr)) {
        yearlyMap.set(yr, { year: yr, incomeMinor: 0, expenseMinor: 0 });
      }
      const entry = yearlyMap.get(yr);
      if (row._id.type === 'income') entry.incomeMinor = row.totalMinor;
      if (row._id.type === 'expense') entry.expenseMinor = row.totalMinor;
    }

    const budgetComparison = await attachSpentToBudgets(budgets, ctx.queryFilter);

    const savingsGrowth = savingsGoals.map((g) => ({
      name: g.name,
      currentMinor: g.currentSavingsMinor,
      targetMinor: g.targetAmountMinor,
      progressPercentage:
        g.targetAmountMinor > 0
          ? Math.min(100, Number(((g.currentSavingsMinor / g.targetAmountMinor) * 100).toFixed(1)))
          : 0,
    }));

    res.json({
      success: true,
      dateRange: { start, end },
      monthlyIncomeVsExpense: Array.from(monthlyMap.values()),
      expenseCategoryBreakdown: categoryAgg.map((c) => ({
        category: c._id || 'Miscellaneous',
        totalMinor: c.totalMinor,
        count: c.count,
      })),
      dailySpendingTrend: dailyAgg.map((d) => ({ date: d._id, expenseMinor: d.expenseMinor })),
      weeklySpendingTrend: weeklyAgg.map((w) => ({
        week: `${w._id.year}-W${String(w._id.week).padStart(2, '0')}`,
        expenseMinor: w.expenseMinor,
      })),
      yearlyOverview: Array.from(yearlyMap.values()),
      vehicleFuelExpenses: fuelMonthlyAgg.map((f) => ({
        label: `${monthNames[f._id.month - 1]} ${String(f._id.year).slice(-2)}`,
        totalCostMinor: f.totalCostMinor,
        totalQuantity: Number(f.totalQuantity.toFixed(2)),
        totalDistance: Number(f.totalDistance.toFixed(2)),
      })),
      budgetComparison: budgetComparison.map((b) => ({
        name: b.name,
        budgetMinor: b.amountMinor,
        spentMinor: b.spentMinor,
        percentageUsed: b.percentageUsed,
      })),
      savingsGrowth,
    });
  } catch (err) {
    next(err);
  }
}


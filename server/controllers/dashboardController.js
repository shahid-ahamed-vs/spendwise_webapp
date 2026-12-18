import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { FuelRecord } from '../models/FuelRecord.js';
import { BillReminder } from '../models/BillReminder.js';
import { Vehicle } from '../models/Vehicle.js';
import { resolveDateRange, getMonthWindow } from '../utils/dateRange.js';
import { resolveWorkspaceContext } from '../services/workspaceService.js';
import { attachSpentToBudgets } from '../services/budgetNotificationService.js';
import { syncBillStatusesAndNotify } from '../services/billReminderService.js';

export async function getDashboardSummary(req, res, next) {
  try {
    const ctx = await resolveWorkspaceContext(req.user);
    const { period = 'this_month', startDate, endDate, tzOffsetMinutes = 0 } = req.query;
    const { start, end } = resolveDateRange({ period, startDate, endDate, tzOffsetMinutes });

    await syncBillStatusesAndNotify(req.user._id).catch(() => {});

    const now = new Date();
    const currentMonth = now.getUTCMonth() + 1;
    const currentYear = now.getUTCFullYear();
    const monthWindow = getMonthWindow(currentYear, currentMonth, tzOffsetMinutes);

    // 1. Filtered Period Totals + Lifetime Balance + Current Month Spending
    const [
      periodAgg,
      allTimeAgg,
      currentMonthAgg,
      categoryExpenseAgg,
      monthlyBarAgg,
      dailyLineAgg,
      recentTransactions,
      monthBudgets,
      savingsGoals,
      fuelSummaryAgg,
      vehicleCount,
      upcomingBills,
    ] = await Promise.all([
      Transaction.aggregate([
        { $match: { ...ctx.queryFilter, date: { $gte: start, $lte: end } } },
        { $group: { _id: '$type', totalMinor: { $sum: '$amountMinor' }, count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $match: { ...ctx.queryFilter } },
        { $group: { _id: '$type', totalMinor: { $sum: '$amountMinor' } } },
      ]),
      Transaction.aggregate([
        { $match: { ...ctx.queryFilter, date: { $gte: monthWindow.start, $lte: monthWindow.end } } },
        { $group: { _id: '$type', totalMinor: { $sum: '$amountMinor' } } },
      ]),
      Transaction.aggregate([
        { $match: { ...ctx.queryFilter, type: 'expense', date: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: '$categoryName',
            totalMinor: { $sum: '$amountMinor' },
            count: { $sum: 1 },
          },
        },
        { $sort: { totalMinor: -1 } },
      ]),
      // Last 6 months bar chart
      Transaction.aggregate([
        {
          $match: {
            ...ctx.queryFilter,
            date: {
              $gte: new Date(Date.UTC(currentYear, currentMonth - 6, 1)),
              $lte: monthWindow.end,
            },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' },
              type: '$type',
            },
            totalMinor: { $sum: '$amountMinor' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      // Daily income vs expense within filtered date range
      Transaction.aggregate([
        { $match: { ...ctx.queryFilter, date: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: {
              day: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
              type: '$type',
            },
            totalMinor: { $sum: '$amountMinor' },
          },
        },
        { $sort: { '_id.day': 1 } },
      ]),
      Transaction.find(ctx.queryFilter).sort({ date: -1, createdAt: -1 }).limit(8),
      Budget.find({ ...ctx.queryFilter, month: currentMonth, year: currentYear }).sort({ budgetType: 1 }),
      SavingsGoal.find({ userId: req.user._id }),
      FuelRecord.aggregate([
        { $match: { userId: req.user._id, date: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: null,
            totalFuelCostMinor: { $sum: '$totalCostMinor' },
            totalFuelQuantity: { $sum: '$quantity' },
            totalDistance: { $sum: '$distanceTravelled' },
            avgMileage: { $avg: '$mileageCalculated' },
            fillCount: { $sum: 1 },
          },
        },
      ]),
      Vehicle.countDocuments({ userId: req.user._id }),
      BillReminder.find({
        userId: req.user._id,
        status: { $in: ['upcoming', 'overdue'] },
      })
        .sort({ dueDate: 1 })
        .limit(5),
    ]);

    const extractTotals = (rows) => {
      let incomeMinor = 0;
      let expenseMinor = 0;
      for (const r of rows) {
        if (r._id === 'income') incomeMinor = r.totalMinor;
        if (r._id === 'expense') expenseMinor = r.totalMinor;
      }
      return { incomeMinor, expenseMinor };
    };

    const periodTotals = extractTotals(periodAgg);
    const allTimeTotals = extractTotals(allTimeAgg);
    const currentMonthTotals = extractTotals(currentMonthAgg);

    const totalSavingsMinor = savingsGoals.reduce((s, g) => s + g.currentSavingsMinor, 0);

    const budgetsWithSpent = await attachSpentToBudgets(monthBudgets, ctx.queryFilter);
    const overallBudget = budgetsWithSpent.find((b) => b.budgetType === 'overall');
    const monthlyBudgetMinor = overallBudget
      ? overallBudget.amountMinor
      : budgetsWithSpent.reduce((s, b) => s + b.amountMinor, 0);

    // Format monthly 6-month series
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlySeriesMap = new Map();
    for (let offset = 5; offset >= 0; offset--) {
      const dt = new Date(Date.UTC(currentYear, currentMonth - 1 - offset, 1));
      const key = `${dt.getUTCFullYear()}-${dt.getUTCMonth() + 1}`;
      monthlySeriesMap.set(key, {
        label: `${monthNames[dt.getUTCMonth()]} ${String(dt.getUTCFullYear()).slice(-2)}`,
        incomeMinor: 0,
        expenseMinor: 0,
      });
    }
    for (const row of monthlyBarAgg) {
      const key = `${row._id.year}-${row._id.month}`;
      if (monthlySeriesMap.has(key)) {
        const entry = monthlySeriesMap.get(key);
        if (row._id.type === 'income') entry.incomeMinor = row.totalMinor;
        if (row._id.type === 'expense') entry.expenseMinor = row.totalMinor;
      }
    }

    // Format income vs expense timeline
    const dailyMap = new Map();
    for (const row of dailyLineAgg) {
      const day = row._id.day;
      if (!dailyMap.has(day)) {
        dailyMap.set(day, { date: day, incomeMinor: 0, expenseMinor: 0 });
      }
      const entry = dailyMap.get(day);
      if (row._id.type === 'income') entry.incomeMinor = row.totalMinor;
      if (row._id.type === 'expense') entry.expenseMinor = row.totalMinor;
    }

    const totalExpenseInPeriod = categoryExpenseAgg.reduce((s, c) => s + c.totalMinor, 0);
    const categoryBreakdown = categoryExpenseAgg.map((c) => ({
      category: c._id || 'Miscellaneous',
      totalMinor: c.totalMinor,
      count: c.count,
      percentage: totalExpenseInPeriod > 0 ? Number(((c.totalMinor / totalExpenseInPeriod) * 100).toFixed(1)) : 0,
    }));

    const fuelRow = fuelSummaryAgg[0] || {};
    const remainingBalanceMinor = allTimeTotals.incomeMinor - allTimeTotals.expenseMinor;

    res.json({
      success: true,
      workspaceMode: ctx.workspaceMode,
      period,
      dateRange: { start, end },
      cards: {
        totalIncomeMinor: periodTotals.incomeMinor,
        totalExpensesMinor: periodTotals.expenseMinor,
        remainingBalanceMinor,
        totalSavingsMinor,
        monthlyBudgetMinor,
        monthlySpendingMinor: currentMonthTotals.expenseMinor,
      },
      monthlyFinancialSummary: {
        month: currentMonth,
        year: currentYear,
        incomeMinor: currentMonthTotals.incomeMinor,
        expenseMinor: currentMonthTotals.expenseMinor,
        netSavingsMinor: currentMonthTotals.incomeMinor - currentMonthTotals.expenseMinor,
        savingsRate:
          currentMonthTotals.incomeMinor > 0
            ? Number((((currentMonthTotals.incomeMinor - currentMonthTotals.expenseMinor) / currentMonthTotals.incomeMinor) * 100).toFixed(1))
            : 0,
      },
      charts: {
        incomeVsExpenseLine: Array.from(dailyMap.values()),
        categoryDoughnut: categoryBreakdown,
        monthlyBar: Array.from(monthlySeriesMap.values()),
      },
      recentTransactions,
      topCategories: categoryBreakdown.slice(0, 5),
      budgetProgress: budgetsWithSpent,
      vehicleFuelSummary: {
        vehicleCount,
        totalFuelCostMinor: fuelRow.totalFuelCostMinor || 0,
        totalFuelQuantity: Number((fuelRow.totalFuelQuantity || 0).toFixed(2)),
        totalDistance: Number((fuelRow.totalDistance || 0).toFixed(2)),
        avgMileage: fuelRow.avgMileage ? Number(fuelRow.avgMileage.toFixed(2)) : null,
        fillCount: fuelRow.fillCount || 0,
      },
      upcomingBills,
    });
  } catch (err) {
    next(err);
  }
}


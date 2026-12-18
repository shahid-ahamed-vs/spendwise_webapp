import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  Target,
  CreditCard,
  Plus,
  Fuel,
  BellRing,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatCompactCurrency, formatCurrency, formatDateShort, fromMinorUnits } from '../utils/currency.js';
import StatCard from '../components/ui/StatCard.jsx';
import { DashboardSkeleton } from '../components/ui/Skeleton.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import TransactionModal from '../components/TransactionModal.jsx';

const PERIODS = [
  { key: 'today', label: 'Today' },
  { key: 'this_week', label: 'This Week' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'this_year', label: 'This Year' },
  { key: 'custom', label: 'Custom' },
];

const DOUGHNUT_COLORS = ['#10B981', '#3B82F6', '#6366F1', '#F59E0B', '#EC4899', '#14B8A6', '#8B5CF6', '#64748B'];

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [period, setPeriod] = useState('this_month');
  const [customRange, setCustomRange] = useState({ startDate: '', endDate: '' });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalState, setModalState] = useState({ open: false, type: 'expense' });

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        period,
        tzOffsetMinutes: new Date().getTimezoneOffset(),
      };
      if (period === 'custom' && customRange.startDate && customRange.endDate) {
        params.startDate = customRange.startDate;
        params.endDate = customRange.endDate;
      }
      const res = await api.get('/dashboard', { params });
      setData(res.data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [period, customRange.startDate, customRange.endDate, toast]);

  useEffect(() => {
    if (period === 'custom' && (!customRange.startDate || !customRange.endDate)) {
      return;
    }
    fetchDashboard();
  }, [fetchDashboard, period, customRange.startDate, customRange.endDate]);

  const cards = data?.cards || {};
  const charts = data?.charts || {};
  const monthlySummary = data?.monthlyFinancialSummary || {};
  const fuelSummary = data?.vehicleFuelSummary || {};

  const lineData = (charts.incomeVsExpenseLine || []).map((item) => ({
    ...item,
    income: fromMinorUnits(item.incomeMinor, currency),
    expense: fromMinorUnits(item.expenseMinor, currency),
  }));

  const barData = (charts.monthlyBar || []).map((item) => ({
    ...item,
    income: fromMinorUnits(item.incomeMinor, currency),
    expense: fromMinorUnits(item.expenseMinor, currency),
  }));

  const doughnutData = (charts.categoryDoughnut || []).slice(0, 8).map((item) => ({
    ...item,
    value: fromMinorUnits(item.totalMinor, currency),
  }));

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriod(p.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                period === p.key
                  ? 'bg-gray-900 text-white dark:bg-emerald-500 dark:text-white'
                  : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModalState({ open: true, type: 'income' })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-800 shadow-soft transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-500" />
            Add Income
          </button>
          <button
            type="button"
            onClick={() => setModalState({ open: true, type: 'expense' })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-600"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </button>
        </div>
      </div>

      {period === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-gray-800 dark:bg-gray-900">
          <Calendar className="h-4 w-4 text-gray-400" />
          <input
            type="date"
            value={customRange.startDate}
            onChange={(e) => setCustomRange((r) => ({ ...r, startDate: e.target.value }))}
            className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-800"
          />
          <span className="text-xs text-gray-400">to</span>
          <input
            type="date"
            value={customRange.endDate}
            onChange={(e) => setCustomRange((r) => ({ ...r, endDate: e.target.value }))}
            className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-800"
          />
        </div>
      )}

      {loading && !data ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* 6 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard
              title="Total Income"
              value={formatCurrency(cards.totalIncomeMinor, currency)}
              subtitle="Selected range"
              icon={TrendingUp}
              accent="emerald"
            />
            <StatCard
              title="Total Expenses"
              value={formatCurrency(cards.totalExpensesMinor, currency)}
              subtitle="Selected range"
              icon={TrendingDown}
              accent="rose"
            />
            <StatCard
              title="Remaining Balance"
              value={formatCurrency(cards.remainingBalanceMinor, currency)}
              subtitle="Cumulative net"
              icon={Wallet}
              accent="blue"
            />
            <StatCard
              title="Total Savings"
              value={formatCurrency(cards.totalSavingsMinor, currency)}
              subtitle="Across savings goals"
              icon={PiggyBank}
              accent="indigo"
            />
            <StatCard
              title="Monthly Budget"
              value={formatCurrency(cards.monthlyBudgetMinor, currency)}
              subtitle="Current month limit"
              icon={Target}
              accent="amber"
            />
            <StatCard
              title="Monthly Spending"
              value={formatCurrency(cards.monthlySpendingMinor, currency)}
              subtitle="Current month outflow"
              icon={CreditCard}
              accent="slate"
            />
          </div>

          {/* Charts Row 1: Income vs Expense Line + Category Doughnut */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Income vs Expense Trend
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Daily cashflow inside selected period
                  </p>
                </div>
              </div>
              {lineData.length === 0 ? (
                <EmptyState
                  title="No cashflow data in this range"
                  description="Add an income or expense entry to visualize daily trends."
                  actionLabel="Record Entry"
                  onAction={() => setModalState({ open: true, type: 'expense' })}
                />
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={lineData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" opacity={0.4} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                      <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                      <Tooltip
                        formatter={(val) =>
                          formatCurrency(Math.round(Number(val) * (currency === 'JPY' ? 1 : 100)), currency)
                        }
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #E5E7EB',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line
                        type="monotone"
                        dataKey="income"
                        name="Income"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="expense"
                        name="Expense"
                        stroke="#3B82F6"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Doughnut */}
            <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Category Breakdown
              </h2>
              <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
                Expense distribution by category
              </p>
              {doughnutData.length === 0 ? (
                <EmptyState
                  title="No expenses yet"
                  description="Expenses will automatically populate this category chart."
                />
              ) : (
                <>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={doughnutData}
                          dataKey="value"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={80}
                          paddingAngle={3}
                        >
                          {doughnutData.map((entry, idx) => (
                            <Cell key={entry.category} fill={DOUGHNUT_COLORS[idx % DOUGHNUT_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val) =>
                            formatCurrency(Math.round(Number(val) * (currency === 'JPY' ? 1 : 100)), currency)
                          }
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {doughnutData.slice(0, 4).map((item, idx) => (
                      <div key={item.category} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 truncate text-gray-600 dark:text-gray-300">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: DOUGHNUT_COLORS[idx % DOUGHNUT_COLORS.length] }}
                          />
                          {item.category}
                        </span>
                        <span className="font-medium tabular-nums text-gray-900 dark:text-white">
                          {item.percentage}%
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Charts Row 2: Monthly Bar Chart + Monthly Summary & Fuel Summary */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Monthly Cashflow (Last 6 Months)
              </h2>
              <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
                Comparison of monthly income and expenses
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" opacity={0.4} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                    <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                    <Tooltip
                      formatter={(val) =>
                        formatCurrency(Math.round(Number(val) * (currency === 'JPY' ? 1 : 100)), currency)
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expense" name="Expense" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Financial Summary & Vehicle Fuel Summary */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Monthly Financial Summary
                </h2>
                <div className="mt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Month Inflow</span>
                    <span className="font-semibold text-emerald-600 tabular-nums">
                      {formatCurrency(monthlySummary.incomeMinor, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Month Outflow</span>
                    <span className="font-semibold text-rose-600 tabular-nums">
                      {formatCurrency(monthlySummary.expenseMinor, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-gray-100 pt-2 dark:border-gray-800">
                    <span className="font-medium text-gray-700 dark:text-gray-300">Net Saved</span>
                    <span className="font-semibold text-gray-900 tabular-nums dark:text-white">
                      {formatCurrency(monthlySummary.netSavingsMinor, currency)} ({monthlySummary.savingsRate || 0}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Vehicle Fuel Summary
                  </h2>
                  <Link
                    to="/vehicles"
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline"
                  >
                    <Fuel className="h-3.5 w-3.5" />
                    Vehicles ({fuelSummary.vehicleCount || 0})
                  </Link>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[#F7F9FC] p-2.5 dark:bg-gray-800/60">
                    <span className="text-gray-500 dark:text-gray-400">Fuel Spend</span>
                    <p className="mt-0.5 font-semibold tabular-nums text-gray-900 dark:text-white">
                      {formatCompactCurrency(fuelSummary.totalFuelCostMinor, currency)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F7F9FC] p-2.5 dark:bg-gray-800/60">
                    <span className="text-gray-500 dark:text-gray-400">Avg Mileage</span>
                    <p className="mt-0.5 font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {fuelSummary.avgMileage ? `${fuelSummary.avgMileage} km/u` : 'Pending full tank'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Grid: Recent Transactions, Budget Progress, Top Categories & Upcoming Bills */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Recent Transactions */}
            <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Recent Transactions
                </h2>
                <Link to="/transactions" className="text-xs font-medium text-emerald-600 hover:underline">
                  View all
                </Link>
              </div>
              {(!data?.recentTransactions || data.recentTransactions.length === 0) ? (
                <p className="py-8 text-center text-xs text-gray-500">No recent transactions yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.recentTransactions.slice(0, 6).map((tx) => (
                    <div
                      key={tx._id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-2.5 dark:border-gray-800"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            tx.type === 'income'
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                              : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                          }`}
                        >
                          {tx.type === 'income' ? (
                            <ArrowDownRight className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-gray-900 dark:text-white">
                            {tx.title}
                          </p>
                          <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                            {tx.categoryName} • {formatDateShort(tx.date)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-semibold tabular-nums ${
                          tx.type === 'income' ? 'text-emerald-600' : 'text-gray-900 dark:text-white'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amountMinor, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Budget Progress Bars */}
            <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Monthly Budget Progress
                </h2>
                <Link to="/budgets" className="text-xs font-medium text-emerald-600 hover:underline">
                  Manage
                </Link>
              </div>
              {(!data?.budgetProgress || data.budgetProgress.length === 0) ? (
                <p className="py-8 text-center text-xs text-gray-500">
                  No budgets set for this month yet.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {data.budgetProgress.slice(0, 5).map((b) => {
                    const pct = Math.min(100, b.percentageUsed);
                    const barColor =
                      b.percentageUsed >= 100
                        ? 'bg-rose-500'
                        : b.percentageUsed >= 80
                        ? 'bg-amber-500'
                        : b.percentageUsed >= 50
                        ? 'bg-blue-500'
                        : 'bg-emerald-500';
                    return (
                      <div key={b._id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-gray-800 dark:text-gray-200">{b.name}</span>
                          <span className="tabular-nums text-gray-500 dark:text-gray-400">
                            {formatCompactCurrency(b.spentMinor, currency)} /{' '}
                            {formatCompactCurrency(b.amountMinor, currency)} ({b.percentageUsed}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                          <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top Categories & Upcoming Bill Reminders */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
                <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
                  Top Spending Categories
                </h2>
                {(!data?.topCategories || data.topCategories.length === 0) ? (
                  <p className="py-3 text-xs text-gray-500">No spending recorded in this range.</p>
                ) : (
                  <div className="space-y-2">
                    {data.topCategories.map((c) => (
                      <div key={c.category} className="flex items-center justify-between text-xs">
                        <span className="text-gray-700 dark:text-gray-300">{c.category}</span>
                        <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                          {formatCurrency(c.totalMinor, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-white">
                    <BellRing className="h-4 w-4 text-amber-500" />
                    Upcoming Bills
                  </h2>
                  <Link to="/reminders" className="text-xs font-medium text-emerald-600 hover:underline">
                    View all
                  </Link>
                </div>
                {(!data?.upcomingBills || data.upcomingBills.length === 0) ? (
                  <p className="py-3 text-xs text-gray-500">No upcoming or overdue bills.</p>
                ) : (
                  <div className="space-y-2">
                    {data.upcomingBills.map((bill) => (
                      <div key={bill._id} className="flex items-center justify-between text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-gray-900 dark:text-white">{bill.name}</p>
                          <p
                            className={`text-[11px] ${
                              bill.status === 'overdue' ? 'text-rose-500 font-medium' : 'text-gray-500'
                            }`}
                          >
                            {bill.status === 'overdue' ? 'Overdue • ' : 'Due '}
                            {formatDateShort(bill.dueDate)}
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                          {formatCurrency(bill.amountMinor, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <TransactionModal
        isOpen={modalState.open}
        onClose={() => setModalState((s) => ({ ...s, open: false }))}
        defaultType={modalState.type}
        onSaved={fetchDashboard}
      />
    </div>
  );
}


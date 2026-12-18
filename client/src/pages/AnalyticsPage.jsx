import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { fromMinorUnits } from '../utils/currency.js';
import { Skeleton } from '../components/ui/Skeleton.jsx';

const COLORS = ['#10B981', '#3B82F6', '#6366F1', '#F59E0B', '#EC4899', '#14B8A6', '#8B5CF6', '#64748B'];

export default function AnalyticsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [filters, setFilters] = useState({
    period: 'this_year',
    startDate: '',
    endDate: '',
    categoryId: '',
    paymentMethod: '',
    vehicleId: '',
  });
  const [categories, setCategories] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/vehicles')])
      .then(([cRes, vRes]) => {
        setCategories(cRes.data.categories || []);
        setVehicles(vRes.data.vehicles || []);
      })
      .catch(() => {});
  }, []);

  const loadAnalytics = useCallback(async () => {
    if (filters.period === 'custom' && (!filters.startDate || !filters.endDate)) return;
    try {
      setLoading(true);
      const res = await api.get('/analytics', {
        params: { ...filters, tzOffsetMinutes: new Date().getTimezoneOffset() },
      });
      setData(res.data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleDownload = async (format) => {
    try {
      setDownloading(format);
      const res = await api.get(`/reports/${format}`, {
        params: {
          period: filters.period,
          startDate: filters.startDate,
          endDate: filters.endDate,
          tzOffsetMinutes: new Date().getTimezoneOffset(),
        },
        responseType: 'blob',
      });
      const blob = new Blob([res.data], {
        type:
          format === 'pdf'
            ? 'application/pdf'
            : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spendwise-report-${filters.period}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`${format.toUpperCase()} report downloaded`);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()} report`);
    } finally {
      setDownloading('');
    }
  };

  const monthlyData = (data?.monthlyIncomeVsExpense || []).map((m) => ({
    ...m,
    income: fromMinorUnits(m.incomeMinor, currency),
    expense: fromMinorUnits(m.expenseMinor, currency),
  }));

  const categoryData = (data?.expenseCategoryBreakdown || []).slice(0, 8).map((c) => ({
    ...c,
    amount: fromMinorUnits(c.totalMinor, currency),
  }));

  const dailyData = (data?.dailySpendingTrend || []).map((d) => ({
    ...d,
    expense: fromMinorUnits(d.expenseMinor, currency),
  }));

  const weeklyData = (data?.weeklySpendingTrend || []).map((w) => ({
    ...w,
    expense: fromMinorUnits(w.expenseMinor, currency),
  }));

  const yearlyData = (data?.yearlyOverview || []).map((y) => ({
    ...y,
    income: fromMinorUnits(y.incomeMinor, currency),
    expense: fromMinorUnits(y.expenseMinor, currency),
  }));

  const fuelData = (data?.vehicleFuelExpenses || []).map((f) => ({
    ...f,
    cost: fromMinorUnits(f.totalCostMinor, currency),
  }));

  const budgetData = (data?.budgetComparison || []).map((b) => ({
    ...b,
    budget: fromMinorUnits(b.budgetMinor, currency),
    spent: fromMinorUnits(b.spentMinor, currency),
  }));

  const savingsData = (data?.savingsGrowth || []).map((s) => ({
    ...s,
    saved: fromMinorUnits(s.currentMinor, currency),
    target: fromMinorUnits(s.targetMinor, currency),
  }));

  return (
    <div className="space-y-6">
      {/* Filters & Report Exports */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-soft dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.period}
              onChange={(e) => setFilters((f) => ({ ...f, period: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-800"
            >
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="this_year">This Year</option>
              <option value="all">All Time</option>
              <option value="custom">Custom Range</option>
            </select>

            {filters.period === 'custom' && (
              <>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-800"
                />
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-800"
                />
              </>
            )}

            <select
              value={filters.categoryId}
              onChange={(e) => setFilters((f) => ({ ...f, categoryId: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-800"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={filters.paymentMethod}
              onChange={(e) => setFilters((f) => ({ ...f, paymentMethod: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-800"
            >
              <option value="">All Payment Methods</option>
              {['Cash', 'UPI', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Other'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={filters.vehicleId}
              onChange={(e) => setFilters((f) => ({ ...f, vehicleId: e.target.value }))}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-800"
            >
              <option value="">All Vehicles</option>
              {vehicles.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={downloading === 'pdf'}
              onClick={() => handleDownload('pdf')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <FileText className="h-3.5 w-3.5 text-rose-500" />
              {downloading === 'pdf' ? 'Exporting...' : 'Export PDF'}
            </button>
            <button
              type="button"
              disabled={downloading === 'excel'}
              onClick={() => handleDownload('excel')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {downloading === 'excel' ? 'Exporting...' : 'Export Excel'}
            </button>
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="Monthly Income vs Expenses">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#10B981" radius={[5, 5, 0, 0]} />
                <Bar dataKey="expense" name="Expense" fill="#3B82F6" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Expense Category Breakdown">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} dataKey="amount" nameKey="category" cx="50%" cy="50%" innerRadius={50} outerRadius={85}>
                  {categoryData.map((entry, idx) => (
                    <Cell key={entry.category} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Daily Spending Trends">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="expense" name="Daily Spend" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Weekly Spending Trends">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="expense" name="Weekly Spend" stroke="#6366F1" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Yearly Financial Overview">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#10B981" radius={[5, 5, 0, 0]} />
                <Bar dataKey="expense" name="Expense" fill="#F59E0B" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Vehicle Fuel Expenses">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fuelData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="cost" name="Fuel Cost" fill="#EC4899" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Budget Comparison (Limit vs Spent)">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="budget" name="Budget Limit" fill="#3B82F6" radius={[5, 5, 0, 0]} />
                <Bar dataKey="spent" name="Spent" fill="#10B981" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Savings Goals Progress">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={savingsData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="saved" name="Current Savings" fill="#10B981" radius={[5, 5, 0, 0]} />
                <Bar dataKey="target" name="Target Amount" fill="#94A3B8" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900">
      <h2 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>
      <div className="h-64 w-full">{children}</div>
    </div>
  );
}


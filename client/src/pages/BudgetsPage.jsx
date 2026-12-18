import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, Edit2, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatCurrency, fromMinorUnits } from '../utils/currency.js';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function BudgetsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const now = new Date();
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      budgetType: 'category',
      categoryId: '',
      amount: '',
      notes: '',
    },
  });

  const watchedBudgetType = watch('budgetType');

  const loadBudgets = useCallback(async () => {
    try {
      setLoading(true);
      const [bRes, cRes] = await Promise.all([
        api.get('/budgets', { params: { month, year } }),
        api.get('/categories', { params: { type: 'expense' } }),
      ]);
      setBudgets(bRes.data.budgets || []);
      setCategories(cRes.data.categories || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load budgets');
    } finally {
      setLoading(false);
    }
  }, [month, year, toast]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  const openModal = (item = null) => {
    setEditing(item);
    if (item) {
      reset({
        name: item.name,
        budgetType: item.budgetType,
        categoryId: item.categoryId || '',
        amount: fromMinorUnits(item.amountMinor, currency),
        notes: item.notes || '',
      });
    } else {
      reset({
        name: '',
        budgetType: 'category',
        categoryId: '',
        amount: '',
        notes: '',
      });
    }
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      const payload = { ...values, month, year };
      if (editing) {
        await api.put(`/budgets/${editing._id}`, payload);
        toast.success('Budget updated');
      } else {
        await api.post('/budgets', payload);
        toast.success('Budget created');
      }
      setModalOpen(false);
      loadBudgets();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save budget');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/budgets/${deleteTarget._id}`);
      toast.success('Budget deleted');
      setDeleteTarget(null);
      loadBudgets();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not delete budget');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          >
            {MONTHS.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
          >
            {[year - 1, year, year + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => openModal(null)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-600"
        >
          <Plus className="h-4 w-4" />
          Create Budget
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <EmptyState
          title={`No budgets for ${MONTHS[month - 1]} ${year}`}
          description="Create an overall monthly cap or category-specific spending limits to receive 50%, 80%, and 100% alerts."
          actionLabel="Create First Budget"
          onAction={() => openModal(null)}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {budgets.map((b) => {
            const pct = Math.min(100, b.percentageUsed);
            const statusColor =
              b.percentageUsed >= 100
                ? 'bg-rose-500'
                : b.percentageUsed >= 80
                ? 'bg-amber-500'
                : b.percentageUsed >= 50
                ? 'bg-blue-500'
                : 'bg-emerald-500';
            return (
              <div
                key={b._id}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-lg bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {b.budgetType}
                    </span>
                    <h3 className="mt-1.5 text-base font-semibold text-gray-900 dark:text-white">
                      {b.name}
                    </h3>
                    {b.categoryName && (
                      <p className="text-xs text-gray-500 dark:text-gray-400">Category: {b.categoryName}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openModal(b)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
                      aria-label="Edit budget"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(b)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                      aria-label="Delete budget"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500 dark:text-gray-400">Spent</span>
                    <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                      {formatCurrency(b.spentMinor, currency)} / {formatCurrency(b.amountMinor, currency)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                    <div className={`h-full rounded-full transition-all ${statusColor}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        b.isExceeded ? 'text-rose-600' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {b.isExceeded ? (
                        <>
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Exceeded by {formatCurrency(Math.abs(b.remainingMinor), currency)}
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {formatCurrency(b.remainingMinor, currency)} remaining
                        </>
                      )}
                    </span>
                    <span className="font-semibold tabular-nums text-gray-700 dark:text-gray-300">
                      {b.percentageUsed}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Budget' : 'Create Monthly Budget'}
        subtitle={`For ${MONTHS[month - 1]} ${year}`}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Budget Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Monthly Household Cap or Groceries Limit"
              {...register('name', { required: 'Budget name is required' })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Budget Type
              </label>
              <select
                {...register('budgetType')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                <option value="overall">Overall Monthly Budget</option>
                <option value="category">Category Budget</option>
                <option value="custom">Custom Budget</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Limit ({currency}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                {...register('amount', {
                  required: 'Amount is required',
                  min: { value: 1, message: 'Must be greater than 0' },
                })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm tabular-nums dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              {errors.amount && <p className="mt-1 text-xs text-rose-500">{errors.amount.message}</p>}
            </div>
          </div>

          {watchedBudgetType !== 'overall' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Linked Expense Category
              </label>
              <select
                {...register('categoryId')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                <option value="">All expenses (custom cap)</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.group} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Notes
            </label>
            <textarea
              rows={2}
              {...register('notes')}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium dark:border-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              {editing ? 'Update Budget' : 'Save Budget'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Budget"
        message={`Delete budget "${deleteTarget?.name}"? Transactions will remain intact.`}
      />
    </div>
  );
}


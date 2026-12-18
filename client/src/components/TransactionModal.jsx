import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from './ui/Modal.jsx';
import api from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { fromMinorUnits, toInputDate } from '../utils/currency.js';
import { useAuth } from '../context/AuthContext.jsx';

const INCOME_SOURCES = [
  'Salary',
  'Business Income',
  'Freelancing',
  'Part-time Income',
  'Rental Income',
  'Investment Income',
  'Other Income',
];

const PAYMENT_METHODS = ['Cash', 'UPI', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Other'];

export default function TransactionModal({
  isOpen,
  onClose,
  onSaved,
  initialData = null,
  defaultType = 'expense',
  lockType = false,
}) {
  const { user } = useAuth();
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      type: defaultType,
      title: '',
      amount: '',
      categoryId: '',
      incomeSource: 'Salary',
      date: toInputDate(),
      paymentMethod: 'UPI',
      notes: '',
    },
  });

  const watchedType = watch('type');

  useEffect(() => {
    if (!isOpen) return;
    api
      .get('/categories')
      .then(({ data }) => setCategories(data.categories || []))
      .catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      reset({
        type: initialData.type || defaultType,
        title: initialData.title || '',
        amount: fromMinorUnits(initialData.amountMinor, user?.currency),
        categoryId: initialData.categoryId || '',
        incomeSource: initialData.incomeSource || 'Salary',
        date: toInputDate(initialData.date),
        paymentMethod: initialData.paymentMethod || 'UPI',
        notes: initialData.notes || '',
      });
    } else {
      reset({
        type: defaultType,
        title: '',
        amount: '',
        categoryId: '',
        incomeSource: 'Salary',
        date: toInputDate(),
        paymentMethod: 'UPI',
        notes: '',
      });
    }
    setReceiptFile(null);
  }, [initialData, defaultType, reset, isOpen, user?.currency]);

  const filteredCategories = categories.filter((c) => c.type === watchedType);

  const groupedExpenseCategories = filteredCategories.reduce((acc, cat) => {
    const grp = cat.group || 'CUSTOM';
    if (!acc[grp]) acc[grp] = [];
    acc[grp].push(cat);
    return acc;
  }, {});

  const onSubmit = async (values) => {
    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('type', values.type);
      formData.append('title', values.title.trim());
      formData.append('amount', values.amount);
      if (values.categoryId) formData.append('categoryId', values.categoryId);
      if (values.type === 'income') formData.append('incomeSource', values.incomeSource);
      formData.append('date', values.date);
      formData.append('paymentMethod', values.paymentMethod);
      formData.append('notes', values.notes || '');
      if (receiptFile) {
        formData.append('receipt', receiptFile);
      }

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };

      if (initialData?._id) {
        await api.put(`/transactions/${initialData._id}`, formData, config);
        toast.success('Transaction updated');
      } else {
        await api.post('/transactions', formData, config);
        toast.success(`${values.type === 'income' ? 'Income' : 'Expense'} added`);
      }

      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save transaction');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Transaction' : `Add ${watchedType === 'income' ? 'Income' : 'Expense'}`}
      subtitle="All calculations update your SpendWise dashboard and budgets immediately."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {!lockType && (
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
            {['expense', 'income'].map((t) => (
              <label
                key={t}
                className={`flex cursor-pointer items-center justify-center rounded-lg py-2 text-sm font-medium capitalize transition ${
                  watchedType === t
                    ? t === 'income'
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                <input type="radio" value={t} {...register('type')} className="sr-only" />
                {t}
              </label>
            ))}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Title *
          </label>
          <input
            type="text"
            placeholder={watchedType === 'income' ? 'e.g. Monthly Salary' : 'e.g. Weekly Groceries'}
            {...register('title', { required: 'Title is required' })}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
          {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title.message}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Amount ({user?.currency || 'INR'}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              {...register('amount', {
                required: 'Amount is required',
                min: { value: 0.01, message: 'Amount must be greater than 0' },
              })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 tabular-nums outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
            {errors.amount && <p className="mt-1 text-xs text-rose-500">{errors.amount.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Date *
            </label>
            <input
              type="date"
              {...register('date', { required: 'Date is required' })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
            {errors.date && <p className="mt-1 text-xs text-rose-500">{errors.date.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {watchedType === 'income' ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Income Source
              </label>
              <select
                {...register('incomeSource')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                {INCOME_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Category
              </label>
              <select
                {...register('categoryId')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                <option value="">Select category...</option>
                {Object.entries(groupedExpenseCategories).map(([grp, cats]) => (
                  <optgroup key={grp} label={grp}>
                    {cats.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Payment Method
            </label>
            <select
              {...register('paymentMethod')}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Notes / Description
          </label>
          <textarea
            rows={2}
            placeholder="Optional context or reference..."
            {...register('notes')}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-gray-900 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
        </div>

        {watchedType === 'expense' && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Optional Receipt (JPG, PNG, WEBP, PDF up to 5 MB)
              </label>
              {initialData?.receiptUrl && (
                <a
                  href={initialData.receiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  View current receipt
                </a>
              )}
            </div>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-gray-500 file:mr-3 file:rounded-xl file:border-0 file:bg-emerald-50 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-emerald-700 hover:file:bg-emerald-100 dark:text-gray-400 dark:file:bg-emerald-950/60 dark:file:text-emerald-300"
            />
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-60"
          >
            {submitting ? 'Saving...' : initialData ? 'Save Changes' : 'Record Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}


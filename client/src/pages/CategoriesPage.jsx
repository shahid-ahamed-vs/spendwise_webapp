import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORY_ICON_CHOICES, getCategoryIcon } from '../utils/categoryIcons.js';
import { formatCurrency, fromMinorUnits } from '../utils/currency.js';
import Modal from '../components/ui/Modal.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';

export default function CategoriesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [categories, setCategories] = useState([]);
  const [tab, setTab] = useState('expense');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // Reassignment dialog state if category has transactions
  const [deleteFlow, setDeleteFlow] = useState({ category: null, reassignTo: '', conflictMessage: '' });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      type: 'expense',
      icon: 'Tag',
      color: '#10B981',
      description: '',
      monthlyBudget: '',
    },
  });

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/categories');
      setCategories(data.categories || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openModal = (cat = null) => {
    setEditing(cat);
    if (cat) {
      reset({
        name: cat.name,
        type: cat.type,
        icon: cat.icon || 'Tag',
        color: cat.color || '#10B981',
        description: cat.description || '',
        monthlyBudget: cat.monthlyBudgetMinor ? fromMinorUnits(cat.monthlyBudgetMinor, currency) : '',
      });
    } else {
      reset({
        name: '',
        type: tab,
        icon: 'Tag',
        color: '#10B981',
        description: '',
        monthlyBudget: '',
      });
    }
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await api.put(`/categories/${editing._id}`, values);
        toast.success('Category updated');
      } else {
        await api.post('/categories', { ...values, group: 'CUSTOM' });
        toast.success('Custom category created');
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save category');
    }
  };

  const attemptDelete = async (cat, reassignTo = '') => {
    try {
      const url = reassignTo
        ? `/categories/${cat._id}?reassignTo=${encodeURIComponent(reassignTo)}`
        : `/categories/${cat._id}`;
      const { data } = await api.delete(url);
      toast.success(data.message);
      setDeleteFlow({ category: null, reassignTo: '', conflictMessage: '' });
      loadCategories();
    } catch (err) {
      if (err?.response?.status === 409) {
        const alternatives = categories.filter((c) => c.type === cat.type && c._id !== cat._id);
        setDeleteFlow({
          category: cat,
          reassignTo: alternatives[0]?._id || '',
          conflictMessage: err.friendlyMessage,
        });
      } else {
        toast.error(err.friendlyMessage || 'Could not delete category');
      }
    }
  };

  const visible = categories.filter((c) => c.type === tab);
  const grouped = visible.reduce((acc, c) => {
    const g = c.group || 'CUSTOM';
    if (!acc[g]) acc[g] = [];
    acc[g].push(c);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900">
          {['expense', 'income'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition ${
                tab === t ? 'bg-emerald-500 text-white' : 'text-gray-600 dark:text-gray-400'
              }`}
            >
              {t} Categories
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openModal(null)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-600"
        >
          <Plus className="h-4 w-4" />
          New Custom Category
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([groupName, cats]) => (
            <div key={groupName}>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {groupName}
              </h2>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {cats.map((cat) => {
                  const Icon = getCategoryIcon(cat.icon);
                  return (
                    <div
                      key={cat._id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-soft dark:border-gray-800 dark:bg-gray-900"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                          style={{ backgroundColor: cat.color || '#10B981' }}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                              {cat.name}
                            </h3>
                            {!cat.isDefault && (
                              <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                                Custom
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
                            {cat.description || 'No description'}
                          </p>
                          {cat.monthlyBudgetMinor > 0 && (
                            <p className="mt-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                              Target cap: {formatCurrency(cat.monthlyBudgetMinor, currency)}/mo
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openModal(cat)}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
                          aria-label="Edit category"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteFlow({ category: cat, reassignTo: '', conflictMessage: '' })
                          }
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          aria-label="Delete category"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Create Custom Category'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Category Name *
              </label>
              <input
                type="text"
                {...register('name', { required: 'Category name is required' })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Type
              </label>
              <select
                disabled={Boolean(editing)}
                {...register('type')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Icon
              </label>
              <select
                {...register('icon')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                {CATEGORY_ICON_CHOICES.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Accent Color
              </label>
              <input
                type="color"
                {...register('color')}
                className="h-[42px] w-full cursor-pointer rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-700 dark:bg-gray-800"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Monthly Budget (Optional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                {...register('monthlyBudget')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Description
            </label>
            <textarea
              rows={2}
              {...register('description')}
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
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      {/* Safe Delete & Reassignment Modal */}
      <Modal
        isOpen={Boolean(deleteFlow.category)}
        onClose={() => setDeleteFlow({ category: null, reassignTo: '', conflictMessage: '' })}
        title={`Delete "${deleteFlow.category?.name}"`}
      >
        <div className="space-y-4 text-sm text-gray-600 dark:text-gray-300">
          {deleteFlow.conflictMessage ? (
            <>
              <p className="rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                {deleteFlow.conflictMessage}
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Reassign existing transactions to:
                </label>
                <select
                  value={deleteFlow.reassignTo}
                  onChange={(e) => setDeleteFlow((d) => ({ ...d, reassignTo: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
                >
                  {categories
                    .filter(
                      (c) =>
                        c.type === deleteFlow.category?.type && c._id !== deleteFlow.category?._id
                    )
                    .map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            </>
          ) : (
            <p>
              Are you sure you want to delete this category? If it has existing transactions, SpendWise will prompt you to reassign them safely first.
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeleteFlow({ category: null, reassignTo: '', conflictMessage: '' })}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium dark:border-gray-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => attemptDelete(deleteFlow.category, deleteFlow.reassignTo)}
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
            >
              {deleteFlow.conflictMessage ? 'Reassign & Delete' : 'Delete Category'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}


import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, CheckCircle2, Edit2, Trash2, Clock, AlertCircle } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatCurrency, formatDateShort, fromMinorUnits, toInputDate } from '../utils/currency.js';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

export default function BillRemindersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [reminders, setReminders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statusTab, setStatusTab] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { register, handleSubmit, reset } = useForm();

  const loadReminders = useCallback(async () => {
    try {
      const [rRes, cRes] = await Promise.all([
        api.get('/reminders'),
        api.get('/categories', { params: { type: 'expense' } }),
      ]);
      setReminders(rRes.data.reminders || []);
      setCategories(cRes.data.categories || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load reminders');
    }
  }, [toast]);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const openModal = (item = null) => {
    setEditing(item);
    if (item) {
      reset({
        name: item.name,
        amount: fromMinorUnits(item.amountMinor, currency),
        dueDate: toInputDate(item.dueDate),
        recurrence: item.recurrence,
        categoryId: item.categoryId || '',
        notes: item.notes || '',
      });
    } else {
      reset({
        name: '',
        amount: '',
        dueDate: toInputDate(),
        recurrence: 'monthly',
        categoryId: '',
        notes: '',
      });
    }
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await api.put(`/reminders/${editing._id}`, values);
        toast.success('Bill reminder updated');
      } else {
        await api.post('/reminders', values);
        toast.success('Bill reminder created');
      }
      setModalOpen(false);
      loadReminders();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not save reminder');
    }
  };

  const handleMarkPaid = async (bill) => {
    try {
      const { data } = await api.post(`/reminders/${bill._id}/pay`, { recordTransaction: true });
      toast.success(data.message);
      loadReminders();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to mark bill paid');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/reminders/${deleteTarget._id}`);
      toast.success('Reminder deleted');
      setDeleteTarget(null);
      loadReminders();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Delete failed');
    }
  };

  const filtered =
    statusTab === 'all' ? reminders : reminders.filter((r) => r.status === statusTab);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900">
          {['all', 'upcoming', 'overdue', 'paid'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                statusTab === tab ? 'bg-emerald-500 text-white' : 'text-gray-600 dark:text-gray-400'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openModal(null)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-600"
        >
          <Plus className="h-4 w-4" />
          Add Bill Reminder
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No bill reminders in this view"
          description="Keep track of rent, electricity, internet, EMI, and insurance due dates."
          actionLabel="Add Bill Reminder"
          onAction={() => openModal(null)}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((bill) => (
            <div
              key={bill._id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-soft dark:border-gray-800 dark:bg-gray-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      bill.status === 'paid'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : bill.status === 'overdue'
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    }`}
                  >
                    {bill.status === 'paid' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : bill.status === 'overdue' ? (
                      <AlertCircle className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {bill.status}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openModal(bill)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(bill)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white">{bill.name}</h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  {bill.categoryName} • {bill.recurrence}
                </p>

                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-lg font-bold tabular-nums text-gray-900 dark:text-white">
                    {formatCurrency(bill.amountMinor, currency)}
                  </span>
                  <span className="text-xs text-gray-500">Due {formatDateShort(bill.dueDate)}</span>
                </div>
              </div>

              {bill.status !== 'paid' && (
                <button
                  type="button"
                  onClick={() => handleMarkPaid(bill)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gray-900 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Paid & Record Expense
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Bill Reminder' : 'Add Bill Reminder'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Bill Name *</label>
            <input
              type="text"
              placeholder="e.g. House Rent, Electricity, Fiber Internet"
              {...register('name', { required: true })}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Amount ({currency}) *</label>
              <input
                type="number"
                step="0.01"
                min="1"
                {...register('amount', { required: true, min: 1 })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Due Date *</label>
              <input
                type="date"
                {...register('dueDate', { required: true })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Recurrence</label>
              <select
                {...register('recurrence')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                <option value="one-time">One-time</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">Category</label>
              <select
                {...register('categoryId')}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
              >
                <option value="">Utilities / General</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm dark:border-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              Save Reminder
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Reminder"
        message={`Delete bill reminder "${deleteTarget?.name}"?`}
      />
    </div>
  );
}

